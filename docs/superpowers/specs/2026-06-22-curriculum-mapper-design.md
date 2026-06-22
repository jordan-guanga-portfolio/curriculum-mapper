# Curriculum Mapper — Design

**Date:** 2026-06-22
**Status:** Approved (design, revised after Schoology spike); pending final spec review before implementation planning

## Purpose

A standalone, standards-based curriculum alignment tool for high school courses. Its real job is to **prove two things**:

1. **Coverage** — every Common Core skill is actually taught in some unit (no standard falls through the cracks).
2. **Assessment alignment** — each taught skill has a proper assessment mapped to it (we measure what we teach).

It also maps **Teaching for Transformation** (Throughlines, Deep Hope, Storyline, FLEx) onto the same curriculum, and **exports** the resulting Quarter → Unit structure as a copy-paste outline that staff can mirror into Schoology by hand.

**Customizability is the central design goal.** Standards, assessment types/criteria, map structure, export templates, and additional frameworks must all be configurable — nothing about Common Core is hardcoded.

## Spike finding that shaped this design (2026-06-22)

Before building, we ran a throwaway spike against the live Schoology REST API (two-legged OAuth 1.0, PLAINTEXT). Results:

- **Auth works.** Authenticated as the primary admin. (Gotcha discovered: `/users/me` returns a 303 redirect; auto-following it re-sends the same OAuth nonce and triggers a false "duplicate nonce / replay" rejection. Fix: follow redirects manually, re-signing each hop.)
- **Reading folders works** (`GET /courses/{section_id}/folder/{id}`), and **creating courses/sections works**.
- **Creating folders is NOT supported** by the public REST API. Every plausible endpoint failed: `POST /sections/{id}/folders` → 405; `POST /courses/{id}/folder/0` → 405; `PUT /courses/{id}/folders` → 400 (routes to course validation); `POST /sections/{id}/documents` with a folder type → 400 ("must give a file, url, or embed"). The official docs only document `GET` for course folders.

**Decision:** drop programmatic folder creation entirely. The app **exports** the Quarter/Unit outline instead; folders are created manually in Schoology. This removes all Schoology API/OAuth/credential complexity from the app. (Alternatives considered and rejected for v1: browser automation of the Schoology UI — too fragile; template-course + Schoology's native copy — possible later.)

## Core concept

The center of the app is an **alignment matrix** connecting three independent things:

### A. Frameworks (the customizable core)
A *Framework* is any set of things curriculum aligns to. Each has nesting *Elements*. A framework's `kind` controls its behavior:

- **standard** — e.g. CCSS ELA/Math (imported codes), or custom school standards / "I can…" statements. These are what assessments must cover.
- **disposition** — e.g. TfT Throughlines. Tagged to units/courses, but not assessed with a quiz.
- **narrative** — e.g. TfT Deep Hope & Storyline. Free-text per course/unit rather than a checkbox tag.

Common Core, Teaching for Transformation, and custom standards are all just frameworks plugged into one engine. Adding/editing a framework requires no schema change.

### B. Curriculum structure
Subject → Course → Term (Quarter/Semester) → Unit. Configurable per subject (quarters vs semesters, unit count, naming, nesting). This structure is what the **export** renders as a folder outline.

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
4. **Gap Report (per course)** — actionable list: unit-less skills, taught-but-unassessed, Throughlines never used. Fix-it links jump to the right unit. **Informational — never blocks anything.**
5. **Export (per course)** — render the course's Term → Unit structure as a **copy-paste outline / checklist** (and a printable view) that staff use to recreate the folders in Schoology by hand. Configurable export template (e.g. include an "Assessments" sub-line per unit, indentation style).

**Settings** holds term templates, assessment rules, and export-template options. **No Schoology credentials — the app does not call Schoology.**

Top-level axis is **Subjects × Years**.

## Data model

```
framework         (id, name, kind: standard|disposition|narrative, source: ccss|tft|custom)
framework_element (id, framework_id, parent_id, code, label, description, sort)  -- self-nesting

subject           (id, name)
course            (id, subject_id, name, year)
term              (id, course_id, label, kind: quarter|semester, sort)
unit              (id, term_id, title, deep_hope?, storyline?, sort)

assessment        (id, unit_id, title, type_id)
assessment_type   (id, label, is_summative)

alignment         (id, element_id, unit_id)            -- skill/throughline tagged to a unit
assessment_map    (id, assessment_id, element_id)      -- assessment measures a skill
```

`framework_element.parent_id` is self-referencing so any framework nests to any depth (CCSS domain→cluster→standard; TfT Throughline→sub-point; or a flat list as the degenerate case).

The three reports fall out of joins — no special tables:
- **Coverage** = standard elements with no `alignment` row → untaught.
- **Assessment alignment** = elements with an `alignment` but no qualifying `assessment_map` (per the configurable rule) → taught-but-unassessed.
- **Formation** = disposition/narrative coverage across units.

The "properly assessed" rule lives in **settings** as config (e.g. `requires_summative: true`) so it's tuned without code changes.

*(Removed vs the pre-spike design: the `folder_sync` table and `course.schoology_section_id` — no longer needed without API push.)*

## Auth & hosting

- App login uses the Supabase Auth + RLS pattern from the accreditation app. Roles: **admin** (frameworks, settings) and **editor** (map courses).
- **No external credentials.** The app is fully self-contained.

## Stack

Mirrors the existing accreditation app: **Next.js 16, Supabase (Postgres + Auth + RLS), shadcn/ui**, hosted on Vercel. Standalone repo at `~/curriculum-mapper`.

## Testing & build order

The riskiest external assumption (Schoology folder creation) was already resolved by the spike — it's out of scope now, so the build is straightforward app work:

1. **Data model + reports first.** Coverage / assessment-alignment / formation tested with seed data ("a skill with no unit shows untaught"; "a taught skill with no summative shows unassessed"). This is the heart — build and test it before UI.
2. **Frameworks + CCSS import.** Bundle the CCSS ELA/Math dataset; test the importer and nesting.
3. **Export renderer.** Pure function: curriculum tree → outline text. Easy to unit-test against expected strings.
4. **UI last.** Built on a trusted data + reports layer.

## Decisions locked during design

- Standalone app (not a module in the accreditation app).
- **No Schoology API integration** — REST API can't create folders (confirmed by spike). The app exports a manual outline instead.
- v1 standards = Common Core ELA + Math; other subjects mappable without a standards framework yet.
- TfT: Throughlines = taggable dispositions; Deep Hope/Storyline = narrative fields; FLEx coverage tracked in the formation report.
- Unified "framework" engine — CCSS, TfT, and custom standards share one model.
- Gap Report warns but never blocks.
- Curriculum structure = Subject → Course → Term (Quarter/Semester) → Unit; export renders Quarters with Units nested.

## Open items (pre-implementation)

- Source the CCSS ELA + Math dataset (codes + descriptions) to bundle for import.
- Confirm the export format(s) staff want (plain indented outline, Markdown, printable PDF).
- (Optional housekeeping) Since the app no longer uses Schoology API access and the consumer key/secret appeared during the spike, the admin may revoke that API key in Schoology for cleanliness.
