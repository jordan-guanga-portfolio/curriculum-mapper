# Export Renderer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render a course's Term → Unit structure as a copy-paste outline (plain text and Markdown), so staff can recreate the folder structure in Schoology by hand.

**Architecture:** A pure `renderOutline(outline, options)` function turns a plain `CourseOutline` structure into text — no DB dependency, fully unit-tested. A `loadCourseOutline(client, courseId)` query assembles that structure from Supabase (integration-tested), and a small CLI script prints it.

**Tech Stack:** TypeScript, Vitest (unit + integration), Supabase client, `tsx`.

## Global Constraints

- TypeScript `strict`. Unit tests `*.test.ts` (`npm test`); integration `*.itest.ts` (`npm run test:integration`, needs `supabase start`).
- The renderer is PURE: same input → same output, no IO, no Date/random.
- Two formats: `'plain'` (2-space indent per level) and `'markdown'` (`#`/`##` headings + `-` bullets). `includeAssessments` toggles an assessment line under each unit.
- Terms and units render in their `sort` order as provided by the caller (the query orders them; the renderer does not re-sort).

**Docker note:** Task 2 and Task 3 require Docker + `supabase start`. Task 1 does not.

---

### Task 1: Outline types and pure renderer

**Files:**
- Create: `src/lib/export/outline.ts`
- Test: `src/lib/export/outline.test.ts`

**Interfaces:**
- Produces:
  - `interface OutlineAssessment { title: string }`
  - `interface OutlineUnit { title: string; assessments: OutlineAssessment[] }`
  - `interface OutlineTerm { label: string; units: OutlineUnit[] }`
  - `interface CourseOutline { courseName: string; terms: OutlineTerm[] }`
  - `interface RenderOptions { format: 'plain' | 'markdown'; includeAssessments: boolean }`
  - `function renderOutline(outline: CourseOutline, options: RenderOptions): string`

**No Docker.**

- [ ] **Step 1: Write the failing test**

Create `src/lib/export/outline.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { renderOutline } from './outline'
import type { CourseOutline } from './outline'

const sample: CourseOutline = {
  courseName: 'Algebra I',
  terms: [
    {
      label: 'Quarter 1',
      units: [
        { title: 'Expressions', assessments: [{ title: 'Expressions Test' }] },
        { title: 'Equations', assessments: [] },
      ],
    },
    {
      label: 'Quarter 2',
      units: [{ title: 'Functions', assessments: [{ title: 'Functions Quiz' }] }],
    },
  ],
}

describe('renderOutline', () => {
  it('renders plain text with 2-space indentation, no assessments', () => {
    const out = renderOutline(sample, { format: 'plain', includeAssessments: false })
    expect(out).toBe(
      'Algebra I\n' +
      '  Quarter 1\n' +
      '    Expressions\n' +
      '    Equations\n' +
      '  Quarter 2\n' +
      '    Functions',
    )
  })

  it('renders plain text with assessments included', () => {
    const out = renderOutline(sample, { format: 'plain', includeAssessments: true })
    expect(out).toBe(
      'Algebra I\n' +
      '  Quarter 1\n' +
      '    Expressions\n' +
      '      [Assessment] Expressions Test\n' +
      '    Equations\n' +
      '  Quarter 2\n' +
      '    Functions\n' +
      '      [Assessment] Functions Quiz',
    )
  })

  it('renders markdown headings and bullets with assessments', () => {
    const out = renderOutline(sample, { format: 'markdown', includeAssessments: true })
    expect(out).toBe(
      '# Algebra I\n' +
      '## Quarter 1\n' +
      '- Expressions\n' +
      '  - Assessment: Expressions Test\n' +
      '- Equations\n' +
      '## Quarter 2\n' +
      '- Functions\n' +
      '  - Assessment: Functions Quiz',
    )
  })

  it('renders an empty course as just its name', () => {
    expect(renderOutline({ courseName: 'Empty', terms: [] }, { format: 'plain', includeAssessments: false }))
      .toBe('Empty')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/export/outline.test.ts`
Expected: FAIL — cannot find module `./outline`.

- [ ] **Step 3: Write the implementation**

Create `src/lib/export/outline.ts`:

```ts
export interface OutlineAssessment {
  title: string
}
export interface OutlineUnit {
  title: string
  assessments: OutlineAssessment[]
}
export interface OutlineTerm {
  label: string
  units: OutlineUnit[]
}
export interface CourseOutline {
  courseName: string
  terms: OutlineTerm[]
}
export interface RenderOptions {
  format: 'plain' | 'markdown'
  includeAssessments: boolean
}

function renderPlain(outline: CourseOutline, includeAssessments: boolean): string {
  const lines: string[] = [outline.courseName]
  for (const term of outline.terms) {
    lines.push('  ' + term.label)
    for (const unit of term.units) {
      lines.push('    ' + unit.title)
      if (includeAssessments) {
        for (const a of unit.assessments) {
          lines.push('      [Assessment] ' + a.title)
        }
      }
    }
  }
  return lines.join('\n')
}

function renderMarkdown(outline: CourseOutline, includeAssessments: boolean): string {
  const lines: string[] = ['# ' + outline.courseName]
  for (const term of outline.terms) {
    lines.push('## ' + term.label)
    for (const unit of term.units) {
      lines.push('- ' + unit.title)
      if (includeAssessments) {
        for (const a of unit.assessments) {
          lines.push('  - Assessment: ' + a.title)
        }
      }
    }
  }
  return lines.join('\n')
}

export function renderOutline(outline: CourseOutline, options: RenderOptions): string {
  return options.format === 'markdown'
    ? renderMarkdown(outline, options.includeAssessments)
    : renderPlain(outline, options.includeAssessments)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/export/outline.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/export/outline.ts src/lib/export/outline.test.ts
git commit -m "feat(export): add pure course outline renderer (plain + markdown)"
```

---

### Task 2: loadCourseOutline query

**Files:**
- Create: `src/lib/export/load-outline.ts`
- Test: `src/lib/export/load-outline.itest.ts`

**Interfaces:**
- Consumes: Supabase client; the `CourseOutline` types from `./outline`.
- Produces:
  - `async function loadCourseOutline(client: SupabaseClient, courseId: string): Promise<CourseOutline>` — fetches the course name, its terms (ordered by `sort`), each term's units (ordered by `sort`), and each unit's assessments (ordered by `title`), shaped into `CourseOutline`. Throws if the course is not found.

**Requires Docker.**

- [ ] **Step 1: Write the query**

Create `src/lib/export/load-outline.ts`:

```ts
import type { SupabaseClient } from '@supabase/supabase-js'
import type { CourseOutline, OutlineTerm } from './outline'

export async function loadCourseOutline(
  client: SupabaseClient,
  courseId: string,
): Promise<CourseOutline> {
  const { data: course, error: courseErr } = await client
    .from('course').select('name').eq('id', courseId).maybeSingle()
  if (courseErr) throw new Error(courseErr.message)
  if (!course) throw new Error(`Course not found: ${courseId}`)

  const { data: termRows, error: termErr } = await client
    .from('term').select('id, label, sort').eq('course_id', courseId).order('sort')
  if (termErr) throw new Error(termErr.message)

  const terms: OutlineTerm[] = []
  for (const term of termRows ?? []) {
    const { data: unitRows, error: unitErr } = await client
      .from('unit').select('id, title, sort').eq('term_id', term.id).order('sort')
    if (unitErr) throw new Error(unitErr.message)

    const units = []
    for (const unit of unitRows ?? []) {
      const { data: asmtRows, error: asmtErr } = await client
        .from('assessment').select('title').eq('unit_id', unit.id).order('title')
      if (asmtErr) throw new Error(asmtErr.message)
      units.push({ title: unit.title, assessments: (asmtRows ?? []).map((a) => ({ title: a.title })) })
    }
    terms.push({ label: term.label, units })
  }

  return { courseName: course.name, terms }
}
```

- [ ] **Step 2: Write the integration test**

Create `src/lib/export/load-outline.itest.ts`:

```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient } from '../db/client'
import { loadCourseOutline } from './load-outline'
import { renderOutline } from './outline'

describe('loadCourseOutline (integration)', () => {
  const client = createServiceClient()
  let courseId: string

  beforeAll(async () => {
    const { data: subj } = await client.from('subject').insert({ name: 'Outline Subj' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'Outline Course', year: '2026' }).select('id').single()
    courseId = course!.id
    const { data: t1 } = await client.from('term')
      .insert({ course_id: courseId, label: 'Quarter 1', kind: 'quarter', sort: 1 }).select('id').single()
    const { data: t2 } = await client.from('term')
      .insert({ course_id: courseId, label: 'Quarter 2', kind: 'quarter', sort: 2 }).select('id').single()
    const { data: u1 } = await client.from('unit')
      .insert({ term_id: t1!.id, title: 'Unit A', sort: 1 }).select('id').single()
    await client.from('unit').insert({ term_id: t2!.id, title: 'Unit B', sort: 1 })
    const { data: type } = await client.from('assessment_type')
      .insert({ label: 'Outline Test', is_summative: true }).select('id').single()
    await client.from('assessment').insert({ unit_id: u1!.id, title: 'A Test', type_id: type!.id })
  })

  it('assembles a CourseOutline ordered by term/unit sort, renderable to text', async () => {
    const outline = await loadCourseOutline(client, courseId)
    expect(outline.courseName).toBe('Outline Course')
    expect(outline.terms.map((t) => t.label)).toEqual(['Quarter 1', 'Quarter 2'])
    expect(outline.terms[0].units[0].title).toBe('Unit A')
    expect(outline.terms[0].units[0].assessments.map((a) => a.title)).toEqual(['A Test'])

    const text = renderOutline(outline, { format: 'plain', includeAssessments: true })
    expect(text).toContain('Outline Course')
    expect(text).toContain('    Unit A')
    expect(text).toContain('      [Assessment] A Test')
  })

  it('throws for a missing course', async () => {
    await expect(loadCourseOutline(client, '00000000-0000-0000-0000-000000000000'))
      .rejects.toThrow('Course not found')
  })
})
```

- [ ] **Step 3: Run integration tests**

Run: `npm run test:integration`
Expected: all pass (previous 6 + these 2 = 8).

- [ ] **Step 4: Commit**

```bash
git add src/lib/export/load-outline.ts src/lib/export/load-outline.itest.ts
git commit -m "feat(export): add loadCourseOutline query"
```

---

### Task 3: Export CLI script

**Files:**
- Create: `scripts/export-course.ts`
- Modify: `package.json` (add `export-course` script)

**Interfaces:**
- Consumes: `createServiceClient`, `loadCourseOutline`, `renderOutline`.
- Produces: `npm run export-course -- <courseId> [--markdown] [--assessments]` prints the outline to stdout.

**Requires Docker + local Supabase + `.env.local`.**

- [ ] **Step 1: Write the script**

Create `scripts/export-course.ts`:

```ts
import { config } from 'dotenv'
config({ path: '.env.local' })

import { createServiceClient } from '../src/lib/db/client'
import { loadCourseOutline } from '../src/lib/export/load-outline'
import { renderOutline } from '../src/lib/export/outline'

async function main() {
  const args = process.argv.slice(2)
  const courseId = args.find((a) => !a.startsWith('--'))
  if (!courseId) {
    console.error('Usage: npm run export-course -- <courseId> [--markdown] [--assessments]')
    process.exit(1)
  }
  const format = args.includes('--markdown') ? 'markdown' : 'plain'
  const includeAssessments = args.includes('--assessments')

  const client = createServiceClient()
  const outline = await loadCourseOutline(client, courseId)
  console.log(renderOutline(outline, { format, includeAssessments }))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
```

- [ ] **Step 2: Add the script**

In `package.json` scripts add: `"export-course": "tsx scripts/export-course.ts"`.

- [ ] **Step 3: Verify against the seeded Algebra I course**

```bash
cd ~/curriculum-mapper
npm run export-course -- 22222222-2222-2222-2222-222222222222 --assessments
```
Expected: prints an outline beginning with `Algebra I`, containing `Quarter 1`, `Expressions`, and `[Assessment] Expressions Test`. (If the seed isn't present, run `supabase db reset` first.)

- [ ] **Step 4: Commit**

```bash
git add scripts/export-course.ts package.json
git commit -m "feat(export): add export-course CLI script"
```

---

## Self-Review

**Spec coverage:**
- "Export — render the Term → Unit structure as a copy-paste outline / printable view" → Task 1 (plain + markdown renderer), Task 3 (CLI) ✓.
- "configurable export template (include an Assessments sub-line)" → `includeAssessments` option, Task 1 ✓.
- DB → outline assembly → Task 2 ✓.

**Placeholder scan:** none — concrete TS/commands throughout.

**Type consistency:** `CourseOutline`/`OutlineTerm`/`OutlineUnit`/`OutlineAssessment`/`RenderOptions` defined in Task 1, consumed unchanged in Tasks 2–3. `renderOutline` (Task 1) and `loadCourseOutline` (Task 2) signatures are used as-is by Task 3.

**Note:** The renderer is the reusable core; Plan 5's Export UI will call `loadCourseOutline` + `renderOutline` server-side and show the result in a copy box.
