# Curriculum Standards Analysis — Design

**Date:** 2026-08-11
**Status:** Approved design, pending implementation plans
**Owner:** Dr. Jordan Guanga (sole user)
**Companion spec:** `2026-08-10-teacher-performance-platform-design.md`

## 1. Purpose

Turn the curriculum mapper into a curriculum planning instrument:

1. Ingest every scope & sequence in the school.
2. Measure them against real standards frameworks.
3. Show, as a heat map, where CSIS is strong and where it has gaps.
4. Drill from there to where a teacher is in a given week, based on the
   assignments they are actually setting.

Item 4 depends on the gradebook pull specced in the companion document. Items
1–3 do not, and have standalone value.

## 2. Inputs gathered

### 2.1 Timetables (2026/27 Semester 1)

Two draft PDFs — grades 1–5 and grades 6–12 — yield the course catalog,
teaching assignments, and contact hours (Units = class periods per week).

**180 courses, 41 teachers.** Elementary 100 courses / 19 teachers; Secondary
80 / 25. Roughly 224 students.

Structural facts the schema must carry:

- Sections are **L = Love** and **J = Joy**; grades 10–12 have no split.
- **Elementary is a homeroom model** — one teacher covers Language Art, Math,
  Science, QT and Character & Leadership for a single roster (~19–20 units).
  **Secondary is departmental** — one subject across many rosters.
- Divisions: Elementary (1–5, plus Prep), Middle (6–8), High (9–12), plus
  Efterskole and 돌봄교실 as separate programs.
- **TfT Flex is timetabled** in grades 9, 10 and 12 — formation has contact time.

### 2.2 Scope & sequence documents (high school, first batch)

27 files. 22 `.docx` share one TfT unit-overview template; 4 Korean Identity
files use a different template; 2 are PDFs.

The shared template is highly structured:

- A table of `STORYLINE` | `DEEP HOPE` — maps directly onto the existing
  `unit.storyline` and `unit.deep_hope` columns.
- A unit table: `Unit` | `State Standards/Objectives` | `Long Term Learning
  Target(s)` | `Supporting Learning Targets` | `Throughline(s)` |
  `Habit(s) of Learning`.

Filenames carry review status — `(APPROVED)`, `(REVIEW NEEDED)`, `(REVIEW)` —
which should be captured, not discarded.

### 2.3 Standards frameworks

| Framework | Elements | Source | Status |
|---|---|---|---|
| CCSS ELA | 989 | `galacticpolymath/standardX` → `formatted_CommonCoreELA.csv` | Verified: all four teacher-cited codes match exactly |
| CCSS Math | 517 | same repo → `formatted_CommonCoreMath.csv` | Verified complete: 317 K–8 + 192 HS + 8 Mathematical Practices; all 14 domains, all 5 HS categories |
| NGSS | 208 | same repo → `CodesForNGSSelements_TedWillard.xlsx`, `PE Codes` sheet | Complete, zero numbering gaps |
| C3 Social Studies | 280 | same repo → `formatted_c3SocialStudies.csv` | Available; no CSIS document cites C3 yet |
| TfT Throughlines | 11 | Extracted from the 22 documents (§6.3) | Derived, needs confirmation |
| TfT Habits of Learning | 5 | Extracted from the 22 documents (§6.3) | Derived, needs confirmation |

**Do not use that repo's `formatted_ngss.csv`.** It carries 188 of the real 201
performance expectations — 13 missing across 11 groups, including `HS-PS1-2`,
which the Grade 10 Chemistry document cites directly. The Willard sheet is the
correct source.

Licensing is clean for school use: CCSS © NGA/CCSSO under public license, NGSS
under public license, C3 public domain. The repository's GPL-3.0 covers its
scripts, not the standards.

**Still to source:** the **AP CEDs** — AP Calculus (`LIM`, `FUN`, `CHA`, `DIF`),
AP Biology (`ENE`, `SYI`, `EVO`), AP Statistics (`VAR`, `DAT`, `UNC`), and AP
Comparative Government CED topics. College Board publishes these per course;
they are in no open dataset.

### 2.4 What was NOT used, and why

The official CCSS ELA (66pp) and Math (93pp) PDFs were supplied. **Neither is
parsed.** Both are print layouts containing no dotted codes — `RI.3.1` would
have to be assembled from the running header (strand), the column a paragraph
sits in (grade), and the list number. Recovering column association needs
word-level coordinates, and a silent misparse would place standards in the wrong
grade and corrupt every heat map cell downstream.

Both PDFs were instead used to **audit** the machine-readable datasets, which is
how the NGSS gap in §2.3 was found. They are retained as authoritative reference
text.

## 3. Decisions

### 3.1 Standards alignment is built in two layers

**Layer 1 — the crosswalk.** Where a course has CSIS-authored standards, map
each CSIS standard to the external standards it corresponds to. Order 100–200
judgments, made once, stable across years.

**Layer 2 — unit alignment.** Align units to whichever framework their document
actually uses. External coverage for CSIS-standard courses then flows
*transitively* through the crosswalk.

Rationale: the inference surface collapses from thousands of fuzzy
objective→standard guesses to a couple hundred standard→standard ones;
standard-to-standard matching compares two pieces of formal curricular language
rather than prose against a code; review happens once rather than every time a
teacher rewrites a unit; and the crosswalk is itself the artifact that answers
"where does CSIS stand against Common Core" at a level the school can act on.

It also surfaces two things immediately: which CSIS standards map to nothing
external, and which external domains no CSIS standard touches.

### 3.2 Extraction is parsing where possible, inference only where necessary

About half the documents cite real codes (§6.2). Those are parsed. Only
documents with no codes go through inference.

### 3.3 Every inferred alignment carries provenance and confidence

`alignment` gains `provenance` (`authored` | `inferred` | `confirmed`),
`confidence`, `rationale`, and `model`. Inferred alignments remain permanently
distinguishable from human-authored ones. Confirming one is a recorded action,
not a silent overwrite.

High-confidence matches auto-accept; low-confidence render as **not matched**;
only the ambiguous middle band enters a review queue. Reviewing everything would
cost as much as doing it by hand.

### 3.4 Extraction lands in staging, never directly in `unit`

`source_document`, `extracted_unit`, `extracted_objective`. The documents come
from many authors in varying formats; extraction *will* misread some, and that
must be caught before it becomes curriculum data.

### 3.5 The heat map encodes five states, not a gradient

| State | Meaning |
|---|---|
| **Assessed** | Aligned and has assessment evidence |
| **Taught, not assessed** | Aligned, no assessment — from `assessmentAlignment()` |
| **No evidence** | Framework adopted for the subject, nothing aligned — a real gap |
| **Not matched** | Document exists but extraction or inference failed — a tooling artifact |
| **No framework** | No standards adopted for the subject — a category, not a failure |

Collapsing **not matched** into **no evidence** turns a parser limitation into an
accusation about a teacher. They must be visibly different colors.

### 3.6 Heat maps render at domain/cluster level, drilling to standard

~2,000 standards against every course is an unreadable grid.
`framework_element.parent_id` already models the hierarchy.

### 3.7 Formation and non-academic subjects get no content framework in v1

Decided 2026-08-11, **extended 2026-08-12**. No standards framework is adopted
for:

| Subject | Timetable labels |
|---|---|
| Bible / QT / Chapel | `Bible`, `QT`, `C/B, Bible, QT, Chapel` |
| Character & Leadership | `Character & Leadership`, `Life Skill` |
| Fine Art | `Fine Art`, `Visual Art & Studio` |
| PE | `P.E.`, `Sports Club`, `Fencing` |

The original four were excluded because ACSI publishes Bible standards but they
sit behind member login, and CSIS-authored standards would have to be written
first. Fine Art and PE were added on 2026-08-12 by the same reasoning: external
frameworks do exist (National Core Arts Standards, SHAPE America), but CSIS is
not adopting them, so there is nothing to measure against and a heat map cell
would be measuring nothing.

These subjects therefore render as **No framework** (§3.5) on any
content-standards heat map — a category, not a gap, and explicitly not a
finding about the teachers.

They are **not** invisible on other axes:

- Their documents carry throughlines and habits like every other, so they appear
  normally on the **TfT heat map**.
- They are still counted on the **scope & sequence document map**, which asks
  whether a plan exists, not whether it aligns to standards. Those are different
  questions and this decision only answers the second.

**Music is deliberately not on this list.** It sits in the same coverage band as
Fine Art and PE but was not named in the 2026-08-12 decision. Treat it as
undecided rather than assuming either way.

Revisit if ACSI Bible standards become available, or if the school decides to
author its own — at which point §3.1's crosswalk applies unchanged.

Implemented as `NO_FRAMEWORK_SUBJECTS` in `src/lib/frameworks/scope.ts` so the
decision is enforced in one place rather than restated per surface.

### 3.8 Metrics are division-aware

An elementary teacher's gradebook spans six subjects for one roster; a secondary
teacher's spans one subject across six rosters. Any per-class or per-week metric
compared across that boundary systematically misrepresents one side. Norms are
computed within division, never across.

## 4. Architecture

**A. Framework library** — converters from each source into the existing
`CcssFramework` JSON shape, then `flattenNodes` → `importFramework`. No new
import machinery; the hierarchy handling already exists and is tested.

**B. Document ingestion** — walk a folder; per file detect template; extract
storyline, deep hope, units, objectives, throughlines, habits, and the standards
column; write to staging with the review status parsed from the filename.

**C. Standards resolution** — parse cited codes where present; otherwise
shortlist candidates and judge with the standard's actual text. Emit alignments
with provenance and confidence per §3.3.

**D. Crosswalk** — CSIS standard → external standard, reviewed once (§3.1).

**E. Heat map UI** — extends `/coverage`, which today renders
`loadCoverageMatrix()` as a counts table. The engine (`coverage()`,
`assessmentAlignment()`) already exists with tests; this is a visualization layer
plus the rollup in §3.6.

## 5. Schema

### 5.1 Alignment provenance

```sql
alter table alignment add column provenance text not null default 'authored'
  check (provenance in ('authored','inferred','confirmed'));
alter table alignment add column confidence numeric;
alter table alignment add column rationale text not null default '';
alter table alignment add column model text not null default '';
```

### 5.2 Course structure

Extends migration `0005` in the companion spec:

```sql
alter table course add column grade_level text;   -- 'Prep','1'..'12','11-12'
alter table course add column section text;       -- 'L','J', null
alter table course add column division text;      -- 'Elementary','Middle','High','Efterskole'
alter table course add column units_per_week numeric;
```

### 5.3 Framework element aliases

```sql
create table framework_element_alias (
  id uuid primary key default gen_random_uuid(),
  element_id uuid not null references framework_element(id) on delete cascade,
  alias text not null,
  unique (element_id, alias)
);
```

Required because teachers write shorthand. The Precalculus document cites
`F-IF.4`; the official code is `HSF-IF.B.4`. Normalization was tested across all
517 math standards with **zero collisions**, so both forms resolve unambiguously
— but the official code stays canonical and the shorthand becomes an alias,
rather than rewriting either side.

### 5.4 Staging

`source_document` (path, filename, detected template, review status, course
match, imported_at), `extracted_unit`, `extracted_objective`. Nothing reaches
`unit` without passing review.

## 6. Findings from the real data

These are outputs of the audit already run, recorded because several are
actionable independent of any software.

### 6.1 Scope & sequence coverage — high school

**24 of 51 high school courses received; 27 outstanding.**

| Teacher | Missing |
|---|---|
| 안은정 | College & Career Research (9, 10-11, 12), 11 Life Design |
| 최훈 | 9 Biology with Lab, 11-12 AP Physics, 11-12 Physics with Lab |
| Hayden | 10 Writing Seminar 2, 12 Strategic Communication, Sports Club |
| 배상희 | Spanish 1 / 2 / Dele 3 |
| 이현아 | Chinese 1 / 2 / HSK III |
| Jordan | 11-12 Applied Science, 10-11 AP Psychology |
| 배은총 | 9 Life Design, 10 Life Design |
| 윤민지 | 9 Fine Art, 10-12 Visual Art & Studio |
| Nick | 9 Algebra 2 (H) |
| 김대현 | Fencing |
| 문인영 외 | Orchestra |
| Family Group HR | C/B, Bible, QT, Chapel |
| *(unassigned)* | 11-12 AP Computer Science (online) |

Science (5 of 8 missing) and Second Language (6 of 6) are thinnest. Math, Social
Study, Korean Identity and Language Arts are near complete.

### 6.2 Frameworks actually cited by teachers

- **CCSS ELA** — Dystopian Literature (`RL.9-10.3`, `W.9-10.9`), Writing for
  Personal Branding (`CCSS.ELA-Literacy.W.11-12.5`)
- **CCSS Math** — Precalculus Honors (`F-IF.4–F-IF.9`, `A-APR.1–A-APR.6`)
- **NGSS** — Grade 10 Chemistry and AP Chemistry (`HS-PS1-1`, `HS-PS1-2`)
- **AP CED** — AP Calculus, AP Biology, AP Statistics, AP Comparative Government
- **Teacher-authored codes** — American Literature (`CHR-1`, `SET-1`, `FIG-1`)
- **No codes** — Algebra 1/2, the Bible courses, World History, Reformation
  History, US History (OpenStax chapters), Hero Literature and Writing Seminar
  (chapter references)

### 6.3 TfT vocabulary

**Throughlines, by frequency:** Order Discoverer 50 · Justice Seeker 39 · Image
Reflector 37 · Truth Seeker 33 · Community Builder 32 · Creation Enjoyer 20 ·
God Worshipper 13 · Servant Worker 11 · Idolatry Discerner 9 · Earth Keeper 6 ·
Beauty Creator 4.

The standard TfT ten plus **Truth Seeker** — either a local addition or from a
different TfT edition. Confirm which.

**Habits of Learning:** Curious Thinking 55 · Courageous Designing 22 · Gracious
Communicating 14 · Purposefully Reflecting 8 · Joy-Filled Collaborating 7. Only
minor spelling drift.

**21 of 22 documents carry both a Storyline and a Deep Hope.**

**Finding — usage is heavily lopsided.** Three throughlines carry the program;
three are nearly absent. If TfT is meant to be formationally balanced, that is a
finding in itself, and **it can be charted today** — no Common Core, no
gradebook, no PowerSchool required.

**Finding — there is no shared vocabulary convention.** The same throughline
appears as `Order Discoverer`, `Order-discoverer`, `ORDER-DISCOVERER`, `Order
Discovering` and bare `Order`; some documents substitute abstract nouns
(`Wonder`, `Stewardship`, `Discernment`, `Wisdom`); one uses the
Creation→Fall→Redemption→Restoration arc in the throughline column. Normalizing
is easy — the finding is that teachers are working from different reference
materials.

### 6.4 Document anomalies to resolve

- **AP Biology has a scope & sequence but is not in the timetable.** 최훈 is
  timetabled for AP Physics and Physics with Lab; no AP Biology appears.
- **Grade 12 Korean Identity has two files**, one suffixed
  `_CAPITALISM_FAREWELL_FINAL_v2`. Currency unknown.
- **Grades 9 and 11 Bible have documents but Bible is not timetabled as its own
  course** — it sits inside "Character & Leadership (C/B, Bible, QT, Chapel)"
  under Family Group Homeroom, except 10 Bible, which sits under 신동휘's math
  load. Planning and scheduling disagree.
- **김희주 / 정회주** — the secondary timetable and the elementary timetable
  credit grades 3–5 Music to differently-named staff for identical assignments.
- **"2J Fine Art" is listed under 2 Love**; **"5M Music"** names a section that
  does not exist.
- **"10 W-Seminar 2" / "10 Writing Seminar 2"** — one course, both spellings, on
  the same page.
- The secondary timetable's period grid is headed **"2nd Semester in 2025/26"**
  while its other pages say 1st Semester 2026/27.

## 7. Risks

### 7.1 Course-name matching

Course names carry the same instability as PowerSchool's `COURSE_NUMBER`
(companion spec §5.3): grade prefixes and section letters baked into the string,
plus in-document spelling variants. A failed match renders as *"this teacher
taught nothing"* — a false accusation. Unmatched courses must render **not
matched**, never zero.

### 7.2 Parser failure looks identical to teacher failure

Demonstrated twice during this analysis. A first pass reported several documents
using zero TfT throughlines, including AP Comparative Government; that document
in fact uses them heavily, formatted `ORDER-DISCOVERER: I look for structures…`,
which a comma-splitter shredded into fragments. Separately, a regex requiring
two-or-three-letter domain codes silently dropped every single-letter CCSS Math
domain, and another excluded every NGSS `HS-` code from a completeness check.

None of these errored. All three produced plausible, wrong numbers.

**Requirement:** any report that attributes an absence to a person must be
traceable to the document text that produced it, and every extractor needs a
counter-check on a document known to contain the thing being counted.

### 7.3 The four Korean Identity documents

They use a different template and are currently unparsed. They must not be
reported as lacking TfT or standards until that template is handled — the
absence is in the parser, not the curriculum.

## 8. Decomposition

| # | Sub-project | Depends on | Notes |
|---|---|---|---|
| A | **Framework library** | — | Converters + import for CCSS ELA, CCSS Math, NGSS, C3, TfT ×2. Self-contained, no document parsing. |
| B | **Course catalog seed** | — | 180 courses from the timetables; `grade_level`, `section`, `division`, `units_per_week`. Resolve §6.4 first. |
| C | **Document extraction** | B | Template detection, staging tables, review queue. Handle the Korean Identity template (§7.3). |
| D | **Standards resolution + crosswalk** | A, C | Code parsing, inference with provenance/confidence, CSIS↔external crosswalk. |
| E | **Heat map UI** | A, D | Rollup to domain/cluster, five-state coloring, drill-down. Extends `/coverage`. |
| F | **Weekly teacher view** | E + companion spec | Requires the gradebook pull. |

**A TfT-only heat map is reachable after A and C alone** — no external standards,
no gradebook, no PowerSchool. Given §6.3, that is the highest value per unit of
work in this document and should probably ship first.

## 9. Out of scope

- Teacher-facing entry of scope & sequence (single user, per companion spec §3.7)
- Writing anything back to PowerSchool
- Automated re-extraction on document change — import is a deliberate action
- Elementary and middle school documents, until supplied
