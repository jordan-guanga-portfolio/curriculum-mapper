# Curriculum Mapper — Design

**Date:** 2026-06-22
**Status:** Approved (design); pending spec review before implementation planning

## Purpose

A standalone, standards-based curriculum alignment tool for high school courses. Its real job is to **prove two things**:

1. **Coverage** — every Common Core skill is actually taught in some unit (no standard falls through the cracks).
2. **Assessment alignment** — each taught skill has a proper assessment mapped to it (we measure what we teach).

As a downstream output, it auto-creates a **Quarter → Unit folder tree** inside the matching Schoology course, so the curriculum map and the LMS stay in sync.

**Customizability is the central design goal.** Standards, assessment types/criteria, map structure, folder output, and additional frameworks (notably Teaching for Transformation) must all be configurable — nothing about Common Core is hardcoded.

## Core concept

The center of the app is an **alignment matrix** connecting three independent things:

### A. Frameworks (the customizable core)
A *Framework* is any set of things curriculum aligns to. Each has nesting *Elements*. A framework's `kind` controls its behavior:

- **standard** — e.g. CCSS ELA/Math (imported codes), or custom school standards / "I can…" statements. These are what assessments must cover.
- **disposition** — e.g. TfT Throughlines (God Worshipper, Justice Seeker, Creation Keeper…). Tagged to units/courses, but not assessed with a quiz.
- **narrative** — e.g. TfT Deep Hope & Storyline. Free-text per course/unit rather than a checkbox tag.

Common Core, Teaching for Transformation, and custom standards are all just frameworks plugged into one engine. Adding/editing a framework requires no schema change.

### B. Curriculum structure
Subject → Course → Term (Quarter/Semester) → Unit. Configurable per subject (quarters vs semesters, unit count, naming, nesting). This structure is also what becomes the Schoology folder tree.

### C. Assessments
Each assessment belongs to a unit, has a configurable type (quiz, project, performance task, rubric…), and maps to one or more standard elements. The school defines what "properly assessed" means via a configurable rule (e.g. a skill needs ≥1 summative).

### Payoff — three computed views
1. **Coverage:** every standard element → which unit(s) teach it → gaps (untaught skills).
2. **Assessment alignment:** every taught skill → which assessment(s) measure it → gaps (taught but unassessed).
3. **Formation:** Throughline / Deep Hope / FLEx coverage across the year.

Alignments are just links (Element↔Unit, Assessment↔Element). Add a framework and it flows through the same matrix and reports.

## App surfaces

**Overview level**
1. **Frameworks admin** — manage frameworks and elements. Import CCSS ELA/Math (bundled dataset), create/edit TfT, add custom standards. Define assessment types and the "properly assessed" rule.
2. **Coverage Matrix** — Subjects × Years grid; each cell shows alignment health (e.g. "Algebra I: 47/52 skills taught, 5 gaps; 38 assessed, 9 unassessed"). Click a cell → drill into the course.

**Class level**
3. **Course Mapper** — one course's working surface. Build the Term → Unit path (reorder, rename, nest). Per unit: tag standard skills, tag Throughlines, write Deep Hope/Storyline narrative, add Assessments (type + which skills they measure).
4. **Gap Report (per course)** — actionable list: unit-less skills, taught-but-unassessed, Throughlines never used. Fix-it links jump to the right unit. **Informational — warns but never blocks the Schoology push.**
5. **Schoology Sync (per course)** — pick the matching Schoology course, see the dry-run plan (new vs existing folders), optionally toggle template extras (e.g. an "Assessments" subfolder), then **Confirm & Push**.

**Settings** holds Schoology credentials, term templates, and the assessment rules.

Top-level axis is **Subjects × Years**.

## Schoology sync engine (`lib/schoology`)

The riskiest part — isolated and independently testable. Four jobs:

1. **Auth & client.** OAuth 1.0 (HMAC-SHA1), two-legged, signing as one privileged API user (admin-enabled account). Key/secret server-side only. All Schoology calls run in server actions / route handlers — never client-side.
2. **Course linking.** Pull the user's Schoology courses/sections via the API; user picks which section a mapper-course maps to. Store the `section_id` link once.
3. **Plan (dry run).** Read the course's existing folder tree (`GET …/courses/{id}/folder/0`). Diff against the desired Term→Unit tree → plan of **create / skip (exists) / rename**. Match via the stored `folder_sync` table first, then fall back to title match (so existing folders get adopted). Nothing is written.
4. **Apply (on confirm).** Execute top-down (Quarters before Units so Units nest correctly), recording each new `folder_id` into `folder_sync`. Re-running re-plans against reality and only creates what's missing → idempotent.

**Safety properties**
- **Create-only.** Never deletes Schoology folders. Removing a unit from the map flags the orphan but leaves it (manual delete). Protects teacher content.
- **Per-folder error handling.** A single folder failure (rate limit, perms) records what succeeded, surfaces the error, and resumes next run — no all-or-nothing corruption.
- **Confirm-first always.**

**Folder layout:** Quarters + Units nested (Quarter folders containing Unit folders).

## Auth & secrets

- Single privileged Schoology API user; OAuth 1.0 HMAC-SHA1 two-legged. Consumer key/secret stored server-side only (Supabase, encrypted at rest), never shipped to the browser.
- App login reuses the Supabase Auth + RLS pattern from the accreditation app. Roles: **admin** (frameworks, settings, sync) and **editor** (map courses).

## Data model

```
framework         (id, name, kind: standard|disposition|narrative, source: ccss|tft|custom)
framework_element (id, framework_id, parent_id, code, label, description, sort)  -- self-nesting

subject           (id, name)
course            (id, subject_id, name, year, schoology_section_id?)
term              (id, course_id, label, kind: quarter|semester, sort)
unit              (id, term_id, title, deep_hope?, storyline?, sort)

assessment        (id, unit_id, title, type_id)
assessment_type   (id, label, is_summative)

alignment         (id, element_id, unit_id)            -- skill/throughline tagged to a unit
assessment_map    (id, assessment_id, element_id)      -- assessment measures a skill

folder_sync       (id, unit_id|term_id, schoology_section_id, schoology_folder_id, last_synced_at)
```

`framework_element.parent_id` is self-referencing so any framework nests to any depth (CCSS domain→cluster→standard; TfT Throughline→sub-point; or a flat list as the degenerate case).

The three reports fall out of joins — no special tables:
- **Coverage** = standard elements with no `alignment` row → untaught.
- **Assessment alignment** = elements with an `alignment` but no qualifying `assessment_map` (per the configurable rule) → taught-but-unassessed.
- **Formation** = disposition/narrative coverage across units.

The "properly assessed" rule lives in **settings** as config (e.g. `requires_summative: true`) so it's tuned without code changes.

## Stack

Mirrors the existing accreditation app: **Next.js 16, Supabase (Postgres + Auth + RLS), shadcn/ui**, hosted on Vercel. Standalone repo at `~/curriculum-mapper`.

## Testing & build order

Prove the riskiest part first:

1. **Spike (day one).** Throwaway script creates one folder in the **sandbox** Schoology course → confirms Schoology's exact create-folder request shape. Nothing else is built until this works.
2. **Sync engine, tested in isolation.** `lib/schoology` (plan + apply + idempotency) gets unit tests with the API mocked (create / skip / rename / orphan-flag), then a few integration tests against the sandbox.
3. **Data model + reports.** Coverage / assessment-alignment / formation tested with seed data ("a skill with no unit shows untaught"; "a taught skill with no summative shows unassessed").
4. **UI last.** Built on an already-trusted engine and data layer.

Because the push is create-only and confirm-first, even a buggy early version can't damage a real class — worst case is an extra folder in the sandbox.

## Decisions locked during design

- Standalone app (not a module in the accreditation app), Schoology-only (no PowerSchool).
- Schoology folders = Quarters + Units nested.
- v1 standards = Common Core ELA + Math; other subjects mappable without a standards framework yet.
- TfT: Throughlines = taggable dispositions; Deep Hope/Storyline = narrative fields; FLEx coverage tracked in the formation report.
- Unified "framework" engine — CCSS, TfT, and custom standards share one model.
- Gap Report warns but never blocks the push.
- Sync is create-only (never auto-deletes), confirm-first, idempotent.
- A sandbox Schoology course is available for the spike.

## Open items (pre-implementation)

- Confirm Schoology API access is enabled and a consumer key/secret is in hand for the privileged user (admin step).
- Verify the create-folder POST body during the spike before building the engine.
