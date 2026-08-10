# Teacher Performance Platform — Design

**Date:** 2026-08-10
**Status:** Approved design, pending implementation plans
**Owner:** Dr. Jordan Guanga (sole user)

## 1. Purpose

Connect three existing apps so that two things happen:

1. **A teacher performance report generates on a schedule every week**, and can be printed.
2. **Scope & sequence lives in the curriculum mapper and is checked against what teachers
   actually entered in their gradebook** — planned vs. taught.

Everything else is out of scope for v1.

## 2. What already exists

| App | Stack | State |
|---|---|---|
| `~/curriculum-mapper` | Next.js 16, Supabase/Postgres, RLS, Playwright + Vitest | Local Supabase only, never deployed. Schema: framework → framework_element → alignment; subject → course → term → unit → assessment |
| `~/gradebook-audit` | Python CLI, ~2000 lines | PowerTeacher Pro CSV → PDF. No persistence. Pipeline: `load_scores` → `build_all` → `render` → `to_pdf` |
| `~/attendance-dashboard` | Streamlit, JSON file storage | **Staff** attendance (근태현황), employee directory, leave requests, recontracting. `lib.py` 91KB |

Two shipped PowerSchool plugins establish the house patterns:

| Plugin | Detail |
|---|---|
| `~/Documents/graduation planner` — `com.csis.gradtrack` v0.7.2 | 17 named queries, `<oauth/>`, `access_request`, `U_GRAD_*` extension tables, `debug.html` probe harness |
| `~/Documents/TBM PLUGIN` — `com.school.tbm` | 31 named queries, `U_TBM_*` tables, Apps Script sync on a 5-minute trigger reading *and* writing PowerSchool |

## 3. Decisions

Each of these was decided during brainstorming; rationale recorded because several
overturn earlier assumptions.

### 3.1 Assignment → plan matching is by **date window**

Each unit and weekly objective carries a date range. Any assignment whose due date falls
in the window counts as evidence for it.

Rejected alternatives: standards-based joining (dead unless teachers actually align
assignments to standards in PowerTeacher), teacher-applied unit tags (non-compliance is
indistinguishable from non-teaching), fuzzy title matching (adds a recurring review chore,
which is what this project exists to remove).

**Stated limitation, to be reproduced in the report itself:** a date-window match proves
an assessment happened *during* a unit. It does **not** prove a specific objective was
assessed. The report must not imply otherwise.

### 3.2 PowerSchool is a read-only source; the hub is off-platform

Route C from `gradebook-audit/HANDOFF.md` — plugin as a data grant, Python stays
off-platform.

Forced by two facts: PowerSchool has no Chrome (cannot produce the PDF) and no scheduler
(cannot run the weekly job). Since both must live outside the SIS anyway, splitting the
hub across both would add a boundary for no gain.

Unlike TBM, **nothing writes back to PowerSchool.** The plugin declares read-only access,
which also makes approval easier.

### 3.3 The PowerSchool pull is the primary path; CSV is a test fixture

**This reverses an earlier position in this conversation.** The pull was initially treated
as the high-risk unknown to design around, on the strength of `HANDOFF.md`, which describes
the discovery spike as never having run against a live instance.

That framing is out of date. `gradtrack` and `TBM` were built afterward and prove
OAuth `client_credentials`, named queries, and external scheduled access against
`https://csis.powerschool.com`. Plugin approval is not the bottleneck.

CSV ingestion is retained — not as a fallback for blocked access, but because testing the
analysis engine against a checked-in fixture beats hitting live PowerSchool on every run.

### 3.4 `TEACHERS` is reachable despite being non-grantable

`gradtrack`'s design doc records that `TEACHERS` is *silently non-grantable* even when
granted in `access_request`. TBM's `getActiveTeachers` works around this: declare
`coreTable="students"`, point every `<column>` at `STUDENTS.ID`, and let the raw `<sql>`
select from `TEACHERS`.

TBM's `CLAUDE.md` states the rule directly: *"The `column` attribute is for permission
validation only — point everything at `STUDENTS.ID`."* This is established practice in
this codebase, not a novel trick.

### 3.5 The staff directory stays in attendance-dashboard

It remains the system of record. A small exporter pushes **identity columns only**:
`powerschool_id`, name, email, team, position, status. Salary, visa status, date of birth,
and contract terms never leave `employees.json`.

Because `employees.json` already carries `powerschool_id`, this joins to PowerSchool on a
real key. **There is no name matching anywhere in the system.**

Rejected: migrating the directory into Postgres (moves HR PII into the same database, and
requires rewriting a large Streamlit app's data layer), and absorbing the app entirely
(many months of work for no v1 benefit).

### 3.6 The hub stores `student_id`, never student names

**This corrects a proposal made earlier in this conversation** to store scores aggregated
per assignment. That is unworkable: `build_all` consumes per-student-per-assignment
records, so an aggregated hub could not replay through the existing analysis engine.

Storing per-student rows keyed by `student_id` with the name column omitted preserves both
properties. `parse.py` already falls back to `student_id` when no name is present, and
`HANDOFF.md` confirms the tool groups by whatever string occupies that column — bare
student numbers behave identically for everything except eyeballing per-student detail
pages, which the weekly report does not contain.

For named per-student detail, run the existing CLI against a fresh pull; names stay in
memory and are never persisted.

### 3.7 Single user, local, no cloud

Sole user is the author. No teacher logins, no per-teacher RLS, no public hosting. Student
grades and staff records stay on a local machine, consistent with how all three apps
already run.

## 4. Architecture

Six components; two are new.

### 4.1 `com.csis.gbaudit` plugin *(new)*

Read-only, modeled on `gradtrack`. `<oauth/>`, an `access_request` block, and
`queries_root/com.csis.gbaudit.named_queries.xml`:

| Query | Purpose |
|---|---|
| `teachers.getActive` | Staff roster. `coreTable="students"`; SQL selects `TEACHERS` (§3.4) |
| `sections.byYear` | teacher → section → course for a school year |
| `assignments.bySection` | PowerTeacher Pro assignments: title, category, due date, points possible |
| `scores.bySection` | Score rows, including a modified timestamp **if one exists** (§8.1) |
| `probe.ptpSchema` | One-off discovery probe (§8.1) |

No `web_root` pages. The probe is executed through `gradtrack`'s existing `debug.html`,
which already has OAuth configured.

Named-query conventions are inherited verbatim from TBM's `CLAUDE.md`: plain `<queries>`
root with no namespace declaration; `:param` syntax, not `~[arg.x]`; no `FETCH FIRST`;
column labels unique within a query; SQL SELECT column count must match the `<columns>`
count exactly. Package by zipping *from inside* the plugin directory, and increment
`version` in `plugin.xml` on every reinstall or PowerSchool serves the previous copy.

### 4.2 `ps_client.py` *(new, ~50 lines, in gradebook-audit)*

Port of `grad-oauth.js`. `client_credentials` token with expiry cache, 401 → refresh →
retry once, POST with `Accept: application/json`, pagination via `pagesize`/`page`.

### 4.3 Ingest adapters

`source_csv.py` (wrapping today's `parse.load_scores`) and `source_powerquery.py`. Both
return `(records, meta)` in the exact shape `load_scores` returns today:

- **records** — one dict per student-assignment score: `student`, `student_id`,
  `assignment`, `category`, `due_date`, `due_dt`, `scored_at`, `scored_dt`,
  `points_possible`, `score`, `status`, `raw_score_text`, `code_in_export`,
  `grade_scale`, `teacher`, `class`, `term`
- **meta** — including the capability flags `has_scored_at`, `has_points_possible`,
  `has_due_date`

`analyse.py` and `render.py` are not modified.

### 4.4 The hub — `platform` schema in curriculum-mapper's Supabase

See §5.

### 4.5 `staff_export.py` *(new, ~50 lines, in attendance-dashboard)*

Reads `employees.json`, writes `platform.staff`. Identity columns only (§3.5).

### 4.6 `weekly_report.py` *(new, in gradebook-audit)*

Pull → upsert into hub → compute coverage → render PDF. Scheduled by launchd.

## 5. Data model

### 5.1 `platform` schema (new)

**`staff`** — `powerschool_id` text PK, `english_name`, `email`, `team`, `position`,
`status`, `synced_at`.

**`section`** — `ps_section_id` text PK, `course_number`, `course_name`,
`teacher_ps_id` → `staff`, `term_id`, `school_id`, `year_id`, `synced_at`.

**`pull`** — one row per pull attempt. `id` uuid PK, `pulled_at`, `source`
(`powerquery`|`csv`), `status` (`ok`|`partial`|`failed`), `has_scored_at`,
`has_points_possible`, `has_due_date`, `row_count`, `note`. This table is what makes data
staleness visible to the report.

**`score_snapshot`** — mirrors the `load_scores` record shape. `id` bigserial PK,
`pull_id` → `pull`, `ps_section_id`, `teacher_ps_id`, `student_id`, `assignment`,
`category`, `due_dt`, `scored_dt`, `points_possible`, `score`, `status`, `term`.
**No student name column** (§3.6). Indexed on `(pull_id)` and `(teacher_ps_id, due_dt)`.

**`coverage_run`** — `id` bigserial PK, `pull_id` → `pull`, `course_id` → `public.course`,
`unit_id` → `public.unit`, `objective_id` → `public.weekly_objective` (nullable),
`week_start` (nullable), `assignments_in_window`, `has_evidence`, `match_status`
(`matched`|`unmatched_course`).

**Grain:** one row per `(pull, unit)` with `objective_id` and `week_start` null — the
unit-level result — plus one row per `(pull, weekly_objective)` with both set, for the
week-level result. Unit-level rows answer "was this unit assessed at all"; week-level rows
answer "was there evidence during the week this objective was planned for." Both are
computed by the same date-window join at different ranges, so the report can show either
without a second engine.

`match_status` carries the §5.3 hazard into the data rather than leaving it implicit:
`unmatched_course` means no `ps_course_number` join was found, and such rows must render
as "not matched" — never as zero coverage.

Snapshots are **append-only**. Every pull writes a new row set tagged with its `pull_id`;
nothing is overwritten. A bad pull cannot destroy good data, and trend questions become
answerable without extra work.

### 5.2 curriculum-mapper migration `0005`

```sql
alter table unit add column starts_on date;
alter table unit add column ends_on date;
alter table course add column ps_course_number text;

create table weekly_objective (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references unit(id) on delete cascade,
  week_start date not null,
  objective text not null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
```

RLS follows the existing `authenticated`-all pattern from `0002_rls.sql` and
`0003_course_framework.sql`.

### 5.3 The `ps_course_number` join — known hazard

`course.ps_course_number` is the join between the mapper and PowerSchool.
`graduation planner/docs/SPIKE_FINDINGS.md` §"Unknown 3" documents that `COURSE_NUMBER`
is **not stable across catalog years**: leading zeros flip (`51040912` in grade 11 vs
`051040912` in grade 12), letters appear embedded (`07014G300`), and course names change
under the same logical course ("Orchestra" → "Symphony Orchestra"). That spike called it
"the single biggest engine risk to design around."

An exact-string join will silently miss recurrences. Here the failure mode is worse than
in gradtrack: a missed join renders as *"this teacher taught nothing this unit"* — a false
accusation against a colleague, and precisely the confounder trap that must be ruled out
before any report names a person.

**Required before seeding:** confirm the normalization rule with the registrar
(established options from the spike — normalize the key, store multiple variants per
logical course, or fall back to `COURSE_NAME`). Until confirmed, unmatched courses must
render as **"not matched"**, never as zero coverage.

## 6. Data flow

```
PowerSchool ──OAuth client_credentials──┐
  (assignments, scores, sections,       │
   teachers, courses)                   ▼
                              ps_client.py → source_powerquery.py
                                             │
employees.json ──staff_export.py─────────────┤
                                             ▼
curriculum-mapper UI ──────────────►  platform schema (Supabase)
  (units, dates, weekly objectives)          │
                                             ▼
                                    coverage engine
                                    (date-window join)
                                             │
                                             ▼
                             weekly_report.py → HTML → Chrome → PDF
```

The report job reads **only the hub**. It never calls PowerSchool, the Streamlit app, or
the Next.js app at render time.

## 7. The weekly report

One to two pages per teacher.

- **Grading currency** — assignments past due with nothing entered, median days-to-mark,
  last gradebook touch. Built on the existing `find_issues()` and its `SEVERITY` /
  `MEANING` tables.
- **Workload** — assignments set this week and rolling four-week, longest gap between
  assignments.
- **Planned vs taught** — units active this week, assignments landing inside each unit's
  date window, units with zero evidence. Carries the §3.1 limitation as printed text.
- **Staff attendance** — optional section from the `staff` sync.

Rendered through the existing `render()` → `to_pdf()` chain (HTML → headless Chrome).

Per the standing principle that figures are supplied and judgement is left to the reader:
the report states counts and intervals. It does not assign ratings or verdicts to staff.

## 8. Risks and open questions

### 8.1 PowerTeacher Pro schema — the one real unknown

Neither shipped plugin touches PTP assignment or score tables. Two questions:

1. What are the assignment and score tables called in this PowerSchool version?
2. **Does a per-score modified timestamp exist?**

`HANDOFF.md` is emphatic that PTP table names must not be guessed from memory — they
differ from the legacy gradebook and vary by version. The sandbox must report them.

The timestamp is what separates "set 12 assignments" from "marked them three weeks late,"
and per `HANDOFF.md` it powers median days-to-mark, "marked N days late," the
slowest-to-mark table, "last score entered," and several of the highest-severity flags.

**Mitigation already exists.** `meta.has_scored_at` is an established flag in `parse.py`.
When absent, timing sections render "unavailable" — never zero.

**The existing `gradebook-audit/powerschool-plugin` discovery spike is now largely
redundant.** It was built to answer "can a plugin run SQL at all," which `gradtrack`
answered on 2026-06-22. What is needed instead is one probe query added to `gradtrack`'s
existing `debug.html` harness.

### 8.2 Course-number normalization

See §5.3. Blocked on a registrar conversation. Cannot be shortcut, and must be resolved
before any report attributes zero coverage to a person.

### 8.3 Scheduling on a laptop

launchd `StartCalendarInterval` fires on next wake if the machine was asleep, so a missed
Monday self-heals. A run that produces no fresh pull still renders from the last good
snapshot (§9).

### 8.4 Naming collision

`gradtrack` already has **student** attendance pages. `attendance-dashboard` holds
**staff** attendance (근태현황). Different data, same word. Every table, function, and
report section in this project states which.

## 9. Failure behavior

- **Pull fails** — write `pull.status='failed'`; render from the most recent `status='ok'`
  snapshot with a banner naming its date. The report degrades; it does not fail.
- **Pull partial** — set the relevant `has_*` flag false; affected sections print
  "unavailable," never zero.
- **Course unmatched** — render "not matched," never zero coverage (§5.3).
- **Re-running the same week** — pulls are keyed by `pull_id`; a re-run appends a new pull
  rather than duplicating or overwriting rows.

## 10. Testing

- **Offline by default.** The CSV fixture path exercises `build_all` and the coverage
  engine with no network and no PowerSchool.
- **Coverage engine unit tests** on date-window edges: an assignment due exactly on a unit
  boundary, one due in a gap between units, and overlapping units.
- **Adapter equivalence test** — the same logical data through `source_csv` and
  `source_powerquery` produces identical `records`.
- **Probe before build** — the PTP schema probe (§8.1) runs before the plugin's production
  queries are written, following the gradtrack sequence of resolving unknowns first.
- Existing curriculum-mapper Vitest and Playwright suites continue to gate its changes.

## 11. Decomposition

Each becomes its own plan and implementation cycle.

| # | Sub-project | Depends on | Notes |
|---|---|---|---|
| 0 | **PTP schema probe** | — | Add one query to `gradtrack`'s `debug.html`. Decides whether §7's timing sections exist. Do first; it is cheap and it de-risks everything after. |
| 1 | **Hub schema + staff sync** | — | `platform` schema, migration `0005`, `staff_export.py`. Independent of PowerSchool; can run in parallel with 0. |
| 2 | **`com.csis.gbaudit` plugin + `ps_client.py` + adapters** | 0 | Production named queries, Python client, both ingest adapters. |
| 3 | **Curriculum dates + weekly objectives + coverage engine** | 1 | Mapper UI for unit dates and weekly objectives; the date-window join. Registrar conversation (§5.3) gates seeding. |
| 4 | **Weekly report + launchd** | 2, 3 | `weekly_report.py`, report sections, scheduling, failure banners. |

## 12. Explicitly out of scope for v1

- Teacher or student logins, and any per-teacher RLS
- Writing anything back to PowerSchool
- Cloud hosting
- Migrating attendance-dashboard's HR data out of JSON
- Student attendance in the weekly report (the mechanism is solved in
  `SPIKE_FINDINGS.md` §G if it is wanted later)
- Per-student named detail pages in the scheduled report (available on demand via the
  existing CLI)
