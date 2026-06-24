# UI Read Surfaces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the data-backed read/import UI — app shell, Frameworks (with CCSS import), Coverage Matrix, and a Course page (Outline/Export + Gap Report) — plus the deferred leaf-standard coverage fix.

**Architecture:** Next.js App Router server components read real data through a server-only data layer (service-role client) and the pure report/export engines. shadcn/ui provides the component primitives. Pure logic (the leaf fix, matrix shaping) is unit-tested; data loaders are integration-tested; pages are verified by `next build` (compiles RSC + types) and a Playwright smoke.

**Tech Stack:** Next.js 16 (App Router, server components), shadcn/ui + Tailwind, Supabase (server-only service-role client), Vitest, Playwright (smoke).

## Global Constraints

- TypeScript `strict`. Unit `*.test.ts` (`npm test`); integration `*.itest.ts` (`npm run test:integration`, needs `supabase start` + `.env.local`).
- Server-only DB access: anything importing `createServiceClient` must be a server component / server action / route handler — NEVER a client component. Add `import 'server-only'` to the server data module.
- The report/export engines from prior plans are reused unchanged except the additive `leafElements` helper.
- **Out of scope (a later Plan 6):** authentication, and all editing (creating/reordering terms/units, tagging skills, adding assessments). This plan is read + import only. Do not build editing forms.
- Coverage must count only LEAF standard elements (those that are not a parent of any other element), so domain/cluster roots are not reported as untaught standards.

**Docker note:** Tasks 3, 5 (integration) and the build/smoke (Task 6) want local Supabase running. Tasks 1, 2, 4 (pure/component/page scaffolding) compile without it but the build in Task 6 needs `.env.local` present.

---

### Task 1: leaf-standard helper (the deferred coverage fix)

**Files:**
- Create: `src/lib/reports/leaves.ts`
- Test: `src/lib/reports/leaves.test.ts`
- Modify: `src/lib/reports/index.ts` (export it)

**Interfaces:**
- Consumes: `FrameworkElement` from `../domain/types`.
- Produces: `function leafElements(elements: FrameworkElement[]): FrameworkElement[]` — returns the elements that are NOT referenced as `parentId` by any other element in the set (i.e., leaves). Order preserved.

**No Docker.**

- [ ] **Step 1: Write the failing test**

Create `src/lib/reports/leaves.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { leafElements } from './leaves'
import type { FrameworkElement } from '../domain/types'

const el = (id: string, parentId: string | null): FrameworkElement => ({
  id, frameworkId: 'f', parentId, code: id, label: id, kind: 'standard',
})

describe('leafElements', () => {
  it('returns only elements that are not a parent of any other', () => {
    // domain D has children C1, C2 (leaves); standalone S (leaf)
    const elements = [el('D', null), el('C1', 'D'), el('C2', 'D'), el('S', null)]
    expect(leafElements(elements).map((e) => e.id)).toEqual(['C1', 'C2', 'S'])
  })

  it('treats a flat list (no parents) as all leaves', () => {
    const elements = [el('A', null), el('B', null)]
    expect(leafElements(elements).map((e) => e.id)).toEqual(['A', 'B'])
  })

  it('returns empty for empty input', () => {
    expect(leafElements([])).toEqual([])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/reports/leaves.test.ts`
Expected: FAIL — cannot find module `./leaves`.

- [ ] **Step 3: Write the implementation**

Create `src/lib/reports/leaves.ts`:

```ts
import type { FrameworkElement } from '../domain/types'

export function leafElements(elements: FrameworkElement[]): FrameworkElement[] {
  const parentIds = new Set<string>()
  for (const e of elements) {
    if (e.parentId) parentIds.add(e.parentId)
  }
  return elements.filter((e) => !parentIds.has(e.id))
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/reports/leaves.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Export from the barrel**

In `src/lib/reports/index.ts` add: `export { leafElements } from './leaves'`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/reports/leaves.ts src/lib/reports/leaves.test.ts src/lib/reports/index.ts
git commit -m "feat(reports): add leafElements helper so coverage counts only leaf standards"
```

---

### Task 2: shadcn/ui setup and app shell

**Files:**
- Create/modify: `components.json`, `src/components/ui/*` (button, card, table), `src/app/layout.tsx`, `src/components/app-nav.tsx`
- Create: `src/app/page.tsx` (home → links to the surfaces)

**Interfaces:**
- Produces: a working app shell with a top nav linking to `/frameworks`, `/coverage`, and a styled base. shadcn components available under `src/components/ui`.

**No Docker (compiles standalone).**

- [ ] **Step 1: Initialize shadcn/ui**

```bash
cd ~/curriculum-mapper
npx --yes shadcn@latest init -d
```
Accept defaults (it detects Next.js + Tailwind). Then add the primitives:
```bash
npx --yes shadcn@latest add button card table badge
```

- [ ] **Step 2: Create the nav component**

Create `src/components/app-nav.tsx`:

```tsx
import Link from 'next/link'

export function AppNav() {
  return (
    <nav className="border-b">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
        <Link href="/" className="font-semibold">Curriculum Mapper</Link>
        <Link href="/frameworks" className="text-sm text-muted-foreground hover:text-foreground">Frameworks</Link>
        <Link href="/coverage" className="text-sm text-muted-foreground hover:text-foreground">Coverage</Link>
      </div>
    </nav>
  )
}
```

- [ ] **Step 3: Wire the nav into the root layout**

In `src/app/layout.tsx`, import `AppNav` and render it above `{children}`, wrapping children in `<main className="mx-auto max-w-5xl px-4 py-6">`. Keep the existing font/metadata setup.

- [ ] **Step 4: Replace the home page**

Replace `src/app/page.tsx` with a simple landing that links to the surfaces:

```tsx
import Link from 'next/link'
import { Card } from '@/components/ui/card'

export default function Home() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Curriculum Mapper</h1>
      <p className="text-muted-foreground">Standards alignment for high school courses.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/frameworks"><Card className="p-4 hover:bg-accent">Frameworks &amp; CCSS import →</Card></Link>
        <Link href="/coverage"><Card className="p-4 hover:bg-accent">Coverage matrix →</Card></Link>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: clean. Run: `npm test` — existing tests still pass.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(ui): add shadcn/ui, app shell, nav, and home landing"
```

---

### Task 3: server data layer for the surfaces

**Files:**
- Create: `src/lib/ui-data/server.ts`
- Test: `src/lib/ui-data/server.itest.ts`

**Interfaces:**
- Consumes: `createServiceClient`, `loadCourseReportInputs`, `coverage`, `assessmentAlignment`, `leafElements`, `loadCourseOutline`, `listFrameworks` (inline query).
- Produces (all server-only):
  - `interface FrameworkSummary { id: string; name: string; source: string; subject: string | null; elementCount: number }`
  - `async function listFrameworkSummaries(): Promise<FrameworkSummary[]>`
  - `interface CourseCoverage { courseId: string; courseName: string; subjectName: string; year: string; taught: number; untaught: number; assessed: number; unassessed: number }`
  - `async function loadCoverageMatrix(): Promise<CourseCoverage[]>` — for every course, computes leaf-standard coverage + assessment alignment (rule `{requiresSummative:true}`) from `loadCourseReportInputs`.
  - `async function loadCourseDetail(courseId: string): Promise<{ coverage: CourseCoverage; outlinePlain: string; outlineMarkdown: string; untaughtCodes: string[]; unassessedCodes: string[] }>`

**Requires Docker.**

- [ ] **Step 1: Write the data module**

Create `src/lib/ui-data/server.ts`:

```ts
import 'server-only'
import { createServiceClient } from '../db/client'
import { loadCourseReportInputs } from '../db/queries'
import { coverage, assessmentAlignment, leafElements } from '../reports'
import { loadCourseOutline } from '../export/load-outline'
import { renderOutline } from '../export/outline'

export interface FrameworkSummary {
  id: string
  name: string
  source: string
  subject: string | null
  elementCount: number
}

export async function listFrameworkSummaries(): Promise<FrameworkSummary[]> {
  const client = createServiceClient()
  const { data: fws, error } = await client.from('framework').select('id, name, source, subject').order('name')
  if (error) throw new Error(error.message)
  const summaries: FrameworkSummary[] = []
  for (const f of fws ?? []) {
    const { count, error: cErr } = await client
      .from('framework_element').select('*', { count: 'exact', head: true }).eq('framework_id', f.id)
    if (cErr) throw new Error(cErr.message)
    summaries.push({ id: f.id, name: f.name, source: f.source, subject: f.subject, elementCount: count ?? 0 })
  }
  return summaries
}

export interface CourseCoverage {
  courseId: string
  courseName: string
  subjectName: string
  year: string
  taught: number
  untaught: number
  assessed: number
  unassessed: number
}

async function computeCourseCoverage(
  client: ReturnType<typeof createServiceClient>,
  course: { id: string; name: string; year: string; subjectName: string },
): Promise<CourseCoverage> {
  const inputs = await loadCourseReportInputs(client, course.id)
  const leaves = leafElements(inputs.elements)
  const cov = coverage(leaves, inputs.alignments)
  const aa = assessmentAlignment({
    elements: leaves,
    alignments: inputs.alignments,
    assessments: inputs.assessments,
    assessmentTypes: inputs.assessmentTypes,
    assessmentMaps: inputs.assessmentMaps,
    rule: { requiresSummative: true },
  })
  return {
    courseId: course.id,
    courseName: course.name,
    subjectName: course.subjectName,
    year: course.year,
    taught: cov.taught.length,
    untaught: cov.untaught.length,
    assessed: aa.assessed.length,
    unassessed: aa.taughtButUnassessed.length,
  }
}

export async function loadCoverageMatrix(): Promise<CourseCoverage[]> {
  const client = createServiceClient()
  const { data: courses, error } = await client
    .from('course').select('id, name, year, subject(name)').order('year')
  if (error) throw new Error(error.message)
  const rows: CourseCoverage[] = []
  for (const c of courses ?? []) {
    const subjectName = (c.subject as unknown as { name: string } | null)?.name ?? ''
    rows.push(await computeCourseCoverage(client, { id: c.id, name: c.name, year: c.year, subjectName }))
  }
  return rows
}

export async function loadCourseDetail(courseId: string): Promise<{
  coverage: CourseCoverage
  outlinePlain: string
  outlineMarkdown: string
  untaughtCodes: string[]
  unassessedCodes: string[]
}> {
  const client = createServiceClient()
  const { data: c, error } = await client
    .from('course').select('id, name, year, subject(name)').eq('id', courseId).maybeSingle()
  if (error) throw new Error(error.message)
  if (!c) throw new Error(`Course not found: ${courseId}`)
  const subjectName = (c.subject as unknown as { name: string } | null)?.name ?? ''

  const inputs = await loadCourseReportInputs(client, courseId)
  const leaves = leafElements(inputs.elements)
  const cov = coverage(leaves, inputs.alignments)
  const aa = assessmentAlignment({
    elements: leaves, alignments: inputs.alignments, assessments: inputs.assessments,
    assessmentTypes: inputs.assessmentTypes, assessmentMaps: inputs.assessmentMaps,
    rule: { requiresSummative: true },
  })
  const outline = await loadCourseOutline(client, courseId)
  return {
    coverage: {
      courseId: c.id, courseName: c.name, subjectName, year: c.year,
      taught: cov.taught.length, untaught: cov.untaught.length,
      assessed: aa.assessed.length, unassessed: aa.taughtButUnassessed.length,
    },
    outlinePlain: renderOutline(outline, { format: 'plain', includeAssessments: true }),
    outlineMarkdown: renderOutline(outline, { format: 'markdown', includeAssessments: true }),
    untaughtCodes: cov.untaught.map((e) => e.code),
    unassessedCodes: aa.taughtButUnassessed.map((e) => e.code),
  }
}
```

- [ ] **Step 2: Write the integration test**

Create `src/lib/ui-data/server.itest.ts`:

```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { loadCoverageMatrix, loadCourseDetail, listFrameworkSummaries } from './server'
import { createServiceClient } from '../db/client'
import { importAllCcss } from '../frameworks/import'

const ALGEBRA = '22222222-2222-2222-2222-222222222222'

describe('ui-data server (integration, seeded)', () => {
  beforeAll(async () => {
    // ensure CCSS frameworks exist for the framework summary test
    await importAllCcss(createServiceClient())
  })

  it('lists framework summaries with element counts', async () => {
    const summaries = await listFrameworkSummaries()
    expect(summaries.length).toBeGreaterThanOrEqual(2)
    const math = summaries.find((s) => s.subject === 'Math')
    expect(math).toBeTruthy()
    expect(math!.elementCount).toBeGreaterThan(0)
  })

  it('computes the coverage matrix including the seeded Algebra course', async () => {
    const matrix = await loadCoverageMatrix()
    const algebra = matrix.find((r) => r.courseId === ALGEBRA)
    expect(algebra).toBeTruthy()
    expect(algebra!.courseName).toBe('Algebra I')
    // seeded: A-SSE.1 taught+assessed, A-SSE.2 untaught (both are leaves)
    expect(algebra!.taught).toBeGreaterThanOrEqual(1)
    expect(algebra!.untaught).toBeGreaterThanOrEqual(1)
  })

  it('loads course detail with outline + gap codes', async () => {
    const detail = await loadCourseDetail(ALGEBRA)
    expect(detail.outlinePlain).toContain('Algebra I')
    expect(detail.untaughtCodes).toContain('A-SSE.2')
    expect(detail.coverage.assessed).toBeGreaterThanOrEqual(1)
  })
})
```

- [ ] **Step 3: Run integration tests**

Run: `npm run test:integration`
Expected: all pass (previous 8 + these 3 = 11). (Run `supabase db reset` first if the seed isn't present.)

- [ ] **Step 4: Commit**

```bash
git add src/lib/ui-data/server.ts src/lib/ui-data/server.itest.ts
git commit -m "feat(ui-data): add server data layer for frameworks, coverage matrix, course detail"
```

---

### Task 4: Frameworks page + CCSS import action

**Files:**
- Create: `src/app/frameworks/page.tsx`
- Create: `src/app/frameworks/actions.ts`

**Interfaces:**
- Consumes: `listFrameworkSummaries`, `importAllCcss`, `createServiceClient`.
- Produces: `/frameworks` server-component page listing frameworks (name, source, subject, element count) in a shadcn Table, with a form button that triggers the `importCcssAction` server action (imports the bundled CCSS, then `revalidatePath('/frameworks')`).

**Compiles standalone; the import action needs Docker+env at runtime.**

- [ ] **Step 1: Write the server action**

Create `src/app/frameworks/actions.ts`:

```ts
'use server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/db/client'
import { importAllCcss } from '@/lib/frameworks/import'

export async function importCcssAction() {
  await importAllCcss(createServiceClient())
  revalidatePath('/frameworks')
}
```

- [ ] **Step 2: Write the page**

Create `src/app/frameworks/page.tsx`:

```tsx
import { listFrameworkSummaries } from '@/lib/ui-data/server'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { importCcssAction } from './actions'

export const dynamic = 'force-dynamic'

export default async function FrameworksPage() {
  const frameworks = await listFrameworkSummaries()
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Frameworks</h1>
        <form action={importCcssAction}>
          <Button type="submit">Import Common Core</Button>
        </form>
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Name</TableHead><TableHead>Source</TableHead><TableHead>Subject</TableHead><TableHead className="text-right">Elements</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {frameworks.length === 0 ? (
            <TableRow><TableCell colSpan={4} className="text-muted-foreground">No frameworks yet — click “Import Common Core”.</TableCell></TableRow>
          ) : frameworks.map((f) => (
            <TableRow key={f.id}>
              <TableCell className="font-medium">{f.name}</TableCell>
              <TableCell><Badge variant="secondary">{f.source}</Badge></TableCell>
              <TableCell>{f.subject ?? '—'}</TableCell>
              <TableCell className="text-right">{f.elementCount}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
```

- [ ] **Step 3: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add src/app/frameworks
git commit -m "feat(ui): frameworks page with CCSS import action"
```

---

### Task 5: Coverage Matrix + Course detail pages

**Files:**
- Create: `src/app/coverage/page.tsx`
- Create: `src/app/courses/[courseId]/page.tsx`

**Interfaces:**
- Consumes: `loadCoverageMatrix`, `loadCourseDetail`.
- Produces: `/coverage` listing courses grouped by year with taught/untaught and assessed/unassessed counts, each linking to `/courses/{id}`; `/courses/{courseId}` showing the coverage summary, gap lists (untaught/unassessed codes), and the export outline in a `<pre>` copy box.

**Compiles standalone; needs Docker+env at runtime.**

- [ ] **Step 1: Write the coverage matrix page**

Create `src/app/coverage/page.tsx`:

```tsx
import Link from 'next/link'
import { loadCoverageMatrix } from '@/lib/ui-data/server'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export const dynamic = 'force-dynamic'

export default async function CoveragePage() {
  const matrix = await loadCoverageMatrix()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Coverage Matrix</h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Course</TableHead><TableHead>Subject</TableHead><TableHead>Year</TableHead>
            <TableHead className="text-right">Taught</TableHead><TableHead className="text-right">Untaught</TableHead>
            <TableHead className="text-right">Assessed</TableHead><TableHead className="text-right">Unassessed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matrix.length === 0 ? (
            <TableRow><TableCell colSpan={7} className="text-muted-foreground">No courses yet.</TableCell></TableRow>
          ) : matrix.map((r) => (
            <TableRow key={r.courseId}>
              <TableCell className="font-medium"><Link className="underline" href={`/courses/${r.courseId}`}>{r.courseName}</Link></TableCell>
              <TableCell>{r.subjectName || '—'}</TableCell>
              <TableCell>{r.year}</TableCell>
              <TableCell className="text-right">{r.taught}</TableCell>
              <TableCell className="text-right">{r.untaught}</TableCell>
              <TableCell className="text-right">{r.assessed}</TableCell>
              <TableCell className="text-right">{r.unassessed}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
```

- [ ] **Step 2: Write the course detail page**

Create `src/app/courses/[courseId]/page.tsx`:

```tsx
import { loadCourseDetail } from '@/lib/ui-data/server'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params
  const detail = await loadCourseDetail(courseId)
  const c = detail.coverage
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{c.courseName}</h1>
        <p className="text-muted-foreground">{c.subjectName || '—'} · {c.year}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4"><div className="text-sm text-muted-foreground">Taught</div><div className="text-2xl font-semibold">{c.taught}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Untaught</div><div className="text-2xl font-semibold">{c.untaught}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Assessed</div><div className="text-2xl font-semibold">{c.assessed}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted-foreground">Unassessed</div><div className="text-2xl font-semibold">{c.unassessed}</div></Card>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 font-semibold">Gaps — untaught standards</h2>
          <div className="flex flex-wrap gap-1">
            {detail.untaughtCodes.length === 0 ? <span className="text-muted-foreground">None 🎉</span>
              : detail.untaughtCodes.map((code) => <Badge key={code} variant="destructive">{code}</Badge>)}
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Gaps — taught but unassessed</h2>
          <div className="flex flex-wrap gap-1">
            {detail.unassessedCodes.length === 0 ? <span className="text-muted-foreground">None 🎉</span>
              : detail.unassessedCodes.map((code) => <Badge key={code} variant="outline">{code}</Badge>)}
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Export outline (copy into Schoology)</h2>
        <pre className="overflow-x-auto rounded-md border bg-muted p-4 text-sm whitespace-pre-wrap">{detail.outlinePlain}</pre>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add src/app/coverage src/app/courses
git commit -m "feat(ui): coverage matrix and course detail pages"
```

---

### Task 6: Production build + Playwright smoke

**Files:**
- Create: `tests/smoke.spec.ts`
- Modify: `package.json` (add `test:smoke` script if Playwright present)

**Interfaces:**
- Produces: a green `next build` and a Playwright smoke that loads `/`, `/frameworks`, `/coverage`, and the seeded course page, asserting key text renders.

**Requires Docker + local Supabase + `.env.local`.**

- [ ] **Step 1: Production build**

Run:
```bash
cd ~/curriculum-mapper
npm run build
```
Expected: build succeeds (compiles all server components; any RSC/type error fails here). Pages using `force-dynamic` won't be statically prerendered (correct — they need the DB).

- [ ] **Step 2: Write a Playwright smoke**

Playwright is available in this environment. Create `tests/smoke.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

const BASE = process.env.SMOKE_BASE_URL ?? 'http://localhost:3000'

test('home, frameworks, coverage, and course pages render', async ({ page }) => {
  await page.goto(BASE + '/')
  await expect(page.getByText('Curriculum Mapper')).toBeVisible()

  await page.goto(BASE + '/frameworks')
  await expect(page.getByRole('heading', { name: 'Frameworks' })).toBeVisible()

  await page.goto(BASE + '/coverage')
  await expect(page.getByRole('heading', { name: 'Coverage Matrix' })).toBeVisible()
  await expect(page.getByText('Algebra I')).toBeVisible()

  await page.goto(BASE + '/courses/22222222-2222-2222-2222-222222222222')
  await expect(page.getByRole('heading', { name: 'Algebra I' })).toBeVisible()
  await expect(page.getByText('Export outline (copy into Schoology)')).toBeVisible()
})
```

- [ ] **Step 3: Run the smoke against a running dev server**

Start the app and run the smoke (the implementer should ensure `.env.local` exists, the seed is present, and CCSS is imported for a fuller page):
```bash
cd ~/curriculum-mapper
npm run build >/dev/null 2>&1
( npm run start & echo $! > /tmp/cm_server.pid ) ; sleep 6
npx playwright test tests/smoke.spec.ts --reporter=line || true
kill "$(cat /tmp/cm_server.pid)" 2>/dev/null || true
```
Expected: the smoke test passes (4 page assertions). If Playwright browsers aren't installed, run `npx playwright install chromium` first. If the dev server / smoke cannot be run in this environment, fall back to asserting `npm run build` succeeded and report that the smoke could not be executed.

- [ ] **Step 4: Commit**

```bash
git add tests/smoke.spec.ts package.json
git commit -m "test(ui): add production build check and Playwright smoke"
```

---

## Self-Review

**Spec coverage:**
- Frameworks admin (list + import CCSS) → Task 4 ✓.
- Coverage Matrix (Subjects × Years health) → Task 5 ✓ (counts via leaf-aware coverage).
- Course-level Gap Report (untaught / taught-but-unassessed) → Task 5 course page ✓.
- Export surface (copy-paste outline) → Task 5 course page `<pre>` ✓.
- Leaf-standard correctness (deferred from Plan 3) → Task 1 + applied in Task 3 ✓.
- **Deliberately deferred to Plan 6:** authentication, and editing (create/reorder/tag). Noted in Global Constraints — this plan is read + import only.

**Placeholder scan:** none.

**Type consistency:** `FrameworkSummary`, `CourseCoverage` and the loader signatures defined in Task 3 are consumed unchanged by Tasks 4–5. `leafElements` (Task 1) is used in Task 3. Page components consume only the loaders' return shapes.

**Note:** Pages use the server-only service-role client and `force-dynamic`; when auth lands (Plan 6) these read paths move to an authenticated, RLS-scoped client and gain a login gate.
