# Frameworks & CCSS Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bundle a real Common Core (ELA + Math) dataset and import it into the frameworks tables as nested elements, and resolve the deferred course↔framework scoping so reports only consider a course's chosen frameworks.

**Architecture:** A bundled JSON dataset (`src/data/ccss.json`) is validated and transformed by pure functions into a framework + nested-element tree, then written to Supabase by an idempotent importer (upsert by code). A new `course_framework` join table records which frameworks a course aligns to, and `loadCourseReportInputs` is scoped to those frameworks. Pure transforms are unit-tested; DB writes are integration-tested.

**Tech Stack:** Supabase (local), `@supabase/supabase-js`, Vitest (unit + integration), TypeScript.

## Global Constraints

- TypeScript `strict`. Unit tests `*.test.ts` (`npm test`, no Docker); integration tests `*.itest.ts` (`npm run test:integration`, needs `supabase start`).
- Domain/db types from Plan 1/2 are unchanged. `framework.kind` ∈ (standard,disposition,narrative); `framework.source` ∈ (ccss,tft,custom).
- A framework element's `kind` is the framework's kind (derived via join — never stored on the element).
- Importer must be idempotent: re-running does not duplicate frameworks or elements (match framework by (name, source); match element by (framework_id, code)).
- The CCSS dataset bundled here is a curated, accurate SUBSET (high-school Algebra + ELA anchor standards), structured to expand later. Code/label values must be real CCSS identifiers.
- All DB writes use the service-role client (`createServiceClient`).

**Docker note:** Tasks 1, 4, 5 require Docker + `supabase start`. Tasks 2, 3 do not.

---

### Task 1: course↔framework association (resolves Plan 2 scoping deferral)

**Files:**
- Create: `supabase/migrations/0003_course_framework.sql`
- Modify: `src/lib/db/queries.ts` (scope elements to the course's frameworks)
- Test: `src/lib/db/queries-scope.itest.ts`

**Interfaces:**
- Consumes: existing schema + `loadCourseReportInputs`.
- Produces: `course_framework(course_id, framework_id)` join table; `loadCourseReportInputs` now returns only elements belonging to the course's associated frameworks (falls back to ALL frameworks when a course has no associations, preserving current behavior/tests).

**Requires Docker.**

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/0003_course_framework.sql`:

```sql
create table course_framework (
  course_id uuid not null references course(id) on delete cascade,
  framework_id uuid not null references framework(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (course_id, framework_id)
);

alter table course_framework enable row level security;
create policy course_framework_authenticated_all on course_framework
  for all to authenticated using (true) with check (true);
grant select, insert, update, delete on course_framework to service_role;
grant select, insert, update, delete on course_framework to authenticated;
```

- [ ] **Step 2: Apply**

```bash
cd ~/curriculum-mapper
supabase db reset
```
Expected: migrations 0001→0003 apply, seed runs, no errors.

- [ ] **Step 3: Scope elements in `loadCourseReportInputs`**

In `src/lib/db/queries.ts`, replace the global element load (the `framework_element ... framework(kind)` fetch and its comment) with a course-scoped version. After computing `unitIds`, add:

```ts
  // Which frameworks does this course align to? If none are explicitly
  // associated, fall back to all frameworks (preserves single-course behavior).
  const courseFrameworks = await selectOrThrow<{ framework_id: string }>(
    client.from('course_framework').select('framework_id').eq('course_id', courseId),
  )
  const frameworkIds = courseFrameworks.map((r) => r.framework_id)

  let elementQuery = client
    .from('framework_element')
    .select('id, framework_id, parent_id, code, label, framework(kind)')
  if (frameworkIds.length > 0) {
    elementQuery = elementQuery.in('framework_id', frameworkIds)
  }
  const elementJoinRows = await selectOrThrow<{
    id: string
    framework_id: string
    parent_id: string | null
    code: string
    label: string
    framework: { kind: FrameworkKind } | null
  }>(elementQuery)
```
Keep the existing throw-on-null-framework mapping that follows. Leave `assessment_type` loaded globally (types are not framework-scoped).

- [ ] **Step 4: Write the scoping integration test**

Create `src/lib/db/queries-scope.itest.ts`:

```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient } from './client'
import { loadCourseReportInputs } from './queries'

describe('loadCourseReportInputs framework scoping (integration)', () => {
  const client = createServiceClient()
  let courseId: string
  let inFrameworkCode: string
  let outFrameworkCode: string

  beforeAll(async () => {
    const { data: subj } = await client.from('subject').insert({ name: 'Scope Subj' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'Scope Course', year: '2026' }).select('id').single()
    courseId = course!.id

    const { data: fwIn } = await client.from('framework')
      .insert({ name: 'Scope FW IN', kind: 'standard', source: 'custom' }).select('id').single()
    const { data: fwOut } = await client.from('framework')
      .insert({ name: 'Scope FW OUT', kind: 'standard', source: 'custom' }).select('id').single()
    inFrameworkCode = 'SCOPE-IN-' + fwIn!.id.slice(0, 8)
    outFrameworkCode = 'SCOPE-OUT-' + fwOut!.id.slice(0, 8)
    await client.from('framework_element').insert([
      { framework_id: fwIn!.id, parent_id: null, code: inFrameworkCode, label: 'in', sort: 1 },
      { framework_id: fwOut!.id, parent_id: null, code: outFrameworkCode, label: 'out', sort: 1 },
    ])
    // associate ONLY fwIn with the course
    await client.from('course_framework').insert({ course_id: courseId, framework_id: fwIn!.id })
  })

  it('returns only elements from the course-associated framework', async () => {
    const inputs = await loadCourseReportInputs(client, courseId)
    const codes = inputs.elements.map((e) => e.code)
    expect(codes).toContain(inFrameworkCode)
    expect(codes).not.toContain(outFrameworkCode)
  })
})
```

- [ ] **Step 5: Run integration tests**

Run: `npm run test:integration`
Expected: all pass (previous 3 + this 1 = 4). The seeded Algebra course has no `course_framework` rows, so it falls back to all frameworks and the existing e2e still passes.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/0003_course_framework.sql src/lib/db/queries.ts src/lib/db/queries-scope.itest.ts
git commit -m "feat(db): add course-framework association and scope report inputs"
```

---

### Task 2: CCSS dataset and its types

**Files:**
- Create: `src/data/ccss.json`
- Create: `src/lib/frameworks/ccss-types.ts`
- Test: `src/lib/frameworks/ccss-data.test.ts`

**Interfaces:**
- Produces:
  - `interface CcssNode { code: string; label: string; children?: CcssNode[] }`
  - `interface CcssFramework { name: string; source: 'ccss'; kind: 'standard'; subject: 'Math' | 'ELA'; roots: CcssNode[] }`
  - the bundled dataset `src/data/ccss.json` (array of `CcssFramework`).

**No Docker.**

- [ ] **Step 1: Create the dataset**

Create `src/data/ccss.json` (a curated, accurate subset — real CCSS codes/labels, nested domain→cluster→standard):

```json
[
  {
    "name": "Common Core Math — High School Algebra",
    "source": "ccss",
    "kind": "standard",
    "subject": "Math",
    "roots": [
      {
        "code": "A-SSE",
        "label": "Seeing Structure in Expressions",
        "children": [
          { "code": "A-SSE.A.1", "label": "Interpret expressions that represent a quantity in terms of its context." },
          { "code": "A-SSE.A.2", "label": "Use the structure of an expression to identify ways to rewrite it." },
          { "code": "A-SSE.B.3", "label": "Choose and produce an equivalent form of an expression to reveal and explain properties of the quantity represented." }
        ]
      },
      {
        "code": "A-APR",
        "label": "Arithmetic with Polynomials and Rational Expressions",
        "children": [
          { "code": "A-APR.A.1", "label": "Understand that polynomials form a system analogous to the integers; add, subtract, and multiply polynomials." },
          { "code": "A-APR.B.2", "label": "Know and apply the Remainder Theorem." }
        ]
      },
      {
        "code": "A-CED",
        "label": "Creating Equations",
        "children": [
          { "code": "A-CED.A.1", "label": "Create equations and inequalities in one variable and use them to solve problems." },
          { "code": "A-CED.A.2", "label": "Create equations in two or more variables to represent relationships between quantities." }
        ]
      },
      {
        "code": "A-REI",
        "label": "Reasoning with Equations and Inequalities",
        "children": [
          { "code": "A-REI.A.1", "label": "Explain each step in solving a simple equation; construct a viable argument to justify a solution method." },
          { "code": "A-REI.B.3", "label": "Solve linear equations and inequalities in one variable." },
          { "code": "A-REI.D.10", "label": "Understand that the graph of an equation in two variables is the set of all its solutions plotted in the coordinate plane." }
        ]
      }
    ]
  },
  {
    "name": "Common Core ELA — Anchor Standards",
    "source": "ccss",
    "kind": "standard",
    "subject": "ELA",
    "roots": [
      {
        "code": "CCRA.R",
        "label": "College and Career Readiness Anchor Standards for Reading",
        "children": [
          { "code": "CCRA.R.1", "label": "Read closely to determine what the text says explicitly and to make logical inferences from it; cite specific textual evidence." },
          { "code": "CCRA.R.2", "label": "Determine central ideas or themes of a text and analyze their development; summarize the key supporting details and ideas." },
          { "code": "CCRA.R.4", "label": "Interpret words and phrases as they are used in a text, including determining technical, connotative, and figurative meanings." }
        ]
      },
      {
        "code": "CCRA.W",
        "label": "College and Career Readiness Anchor Standards for Writing",
        "children": [
          { "code": "CCRA.W.1", "label": "Write arguments to support claims in an analysis of substantive topics or texts, using valid reasoning and relevant and sufficient evidence." },
          { "code": "CCRA.W.2", "label": "Write informative/explanatory texts to examine and convey complex ideas and information clearly and accurately." },
          { "code": "CCRA.W.4", "label": "Produce clear and coherent writing in which the development, organization, and style are appropriate to task, purpose, and audience." }
        ]
      }
    ]
  }
]
```

- [ ] **Step 2: Create the types**

Create `src/lib/frameworks/ccss-types.ts`:

```ts
export interface CcssNode {
  code: string
  label: string
  children?: CcssNode[]
}

export interface CcssFramework {
  name: string
  source: 'ccss'
  kind: 'standard'
  subject: 'Math' | 'ELA'
  roots: CcssNode[]
}
```

- [ ] **Step 3: Write the dataset validation test**

Create `src/lib/frameworks/ccss-data.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import data from '../../data/ccss.json'
import type { CcssFramework, CcssNode } from './ccss-types'

const frameworks = data as CcssFramework[]

function allCodes(nodes: CcssNode[]): string[] {
  return nodes.flatMap((n) => [n.code, ...allCodes(n.children ?? [])])
}

describe('ccss dataset', () => {
  it('has Math and ELA frameworks, all source=ccss kind=standard', () => {
    expect(frameworks.length).toBeGreaterThanOrEqual(2)
    for (const f of frameworks) {
      expect(f.source).toBe('ccss')
      expect(f.kind).toBe('standard')
      expect(['Math', 'ELA']).toContain(f.subject)
      expect(f.roots.length).toBeGreaterThan(0)
    }
  })

  it('has unique non-empty codes within each framework', () => {
    for (const f of frameworks) {
      const codes = allCodes(f.roots)
      expect(codes.every((c) => c.length > 0)).toBe(true)
      expect(new Set(codes).size).toBe(codes.length)
    }
  })
})
```

- [ ] **Step 4: Run test**

Run: `npx vitest run src/lib/frameworks/ccss-data.test.ts`
Expected: PASS (2 tests). (If the JSON import errors, ensure `resolveJsonModule` is enabled in `tsconfig.json` — Next.js's default tsconfig enables it; if not, add `"resolveJsonModule": true` to compilerOptions and note it.)

- [ ] **Step 5: Commit**

```bash
git add src/data/ccss.json src/lib/frameworks/ccss-types.ts src/lib/frameworks/ccss-data.test.ts
git commit -m "feat(frameworks): bundle curated CCSS ELA+Math dataset and types"
```

---

### Task 3: Pure flatten transform (tree → insertable rows)

**Files:**
- Create: `src/lib/frameworks/flatten.ts`
- Test: `src/lib/frameworks/flatten.test.ts`

**Interfaces:**
- Consumes: `CcssNode` from `./ccss-types`.
- Produces:
  - `interface FlatElement { code: string; label: string; parentCode: string | null; sort: number }`
  - `function flattenNodes(roots: CcssNode[]): FlatElement[]` — depth-first; each element records its parent's code (null for roots) and a 0-based sort within its sibling group.

**No Docker.**

- [ ] **Step 1: Write the failing test**

Create `src/lib/frameworks/flatten.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { flattenNodes } from './flatten'
import type { CcssNode } from './ccss-types'

const tree: CcssNode[] = [
  {
    code: 'A-SSE', label: 'Structure', children: [
      { code: 'A-SSE.A.1', label: 'one' },
      { code: 'A-SSE.A.2', label: 'two' },
    ],
  },
  { code: 'A-APR', label: 'Arithmetic' },
]

describe('flattenNodes', () => {
  it('flattens depth-first with parentCode and sibling sort', () => {
    const flat = flattenNodes(tree)
    expect(flat).toEqual([
      { code: 'A-SSE', label: 'Structure', parentCode: null, sort: 0 },
      { code: 'A-SSE.A.1', label: 'one', parentCode: 'A-SSE', sort: 0 },
      { code: 'A-SSE.A.2', label: 'two', parentCode: 'A-SSE', sort: 1 },
      { code: 'A-APR', label: 'Arithmetic', parentCode: null, sort: 1 },
    ])
  })

  it('returns empty for empty input', () => {
    expect(flattenNodes([])).toEqual([])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/frameworks/flatten.test.ts`
Expected: FAIL — cannot find module `./flatten`.

- [ ] **Step 3: Write the implementation**

Create `src/lib/frameworks/flatten.ts`:

```ts
import type { CcssNode } from './ccss-types'

export interface FlatElement {
  code: string
  label: string
  parentCode: string | null
  sort: number
}

export function flattenNodes(roots: CcssNode[]): FlatElement[] {
  const out: FlatElement[] = []
  function walk(nodes: CcssNode[], parentCode: string | null): void {
    nodes.forEach((node, index) => {
      out.push({ code: node.code, label: node.label, parentCode, sort: index })
      if (node.children && node.children.length > 0) {
        walk(node.children, node.code)
      }
    })
  }
  walk(roots, null)
  return out
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/frameworks/flatten.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/frameworks/flatten.ts src/lib/frameworks/flatten.test.ts
git commit -m "feat(frameworks): add pure tree->flat element transform"
```

---

### Task 4: Idempotent importer

**Files:**
- Create: `src/lib/frameworks/import.ts`
- Test: `src/lib/frameworks/import.itest.ts`

**Interfaces:**
- Consumes: `createServiceClient` (caller passes a client), `flattenNodes`, the dataset, types.
- Produces:
  - `async function importFramework(client: SupabaseClient, fw: CcssFramework): Promise<{ frameworkId: string; elementCount: number }>` — upserts the framework (match by name+source), then upserts each element (match by framework_id+code), wiring `parent_id` from `parentCode`. Idempotent.
  - `async function importAllCcss(client: SupabaseClient): Promise<{ frameworks: number; elements: number }>` — imports every framework in `src/data/ccss.json`.

**Requires Docker.**

- [ ] **Step 1: Write the importer**

Create `src/lib/frameworks/import.ts`:

```ts
import type { SupabaseClient } from '@supabase/supabase-js'
import ccss from '../../data/ccss.json'
import type { CcssFramework } from './ccss-types'
import { flattenNodes } from './flatten'

async function findOrCreateFramework(client: SupabaseClient, fw: CcssFramework): Promise<string> {
  const { data: existing, error: selErr } = await client
    .from('framework').select('id').eq('name', fw.name).eq('source', fw.source).maybeSingle()
  if (selErr) throw new Error(selErr.message)
  if (existing) return existing.id
  const { data: created, error: insErr } = await client
    .from('framework').insert({ name: fw.name, kind: fw.kind, source: fw.source }).select('id').single()
  if (insErr) throw new Error(insErr.message)
  return created.id
}

export async function importFramework(
  client: SupabaseClient,
  fw: CcssFramework,
): Promise<{ frameworkId: string; elementCount: number }> {
  const frameworkId = await findOrCreateFramework(client, fw)
  const flat = flattenNodes(fw.roots)

  // Map code -> element id, creating rows that don't exist yet. Parents come
  // before children (depth-first order), so parentCode is always resolvable.
  const idByCode = new Map<string, string>()
  for (const el of flat) {
    const { data: existing, error: selErr } = await client
      .from('framework_element').select('id')
      .eq('framework_id', frameworkId).eq('code', el.code).maybeSingle()
    if (selErr) throw new Error(selErr.message)
    const parentId = el.parentCode ? idByCode.get(el.parentCode) ?? null : null
    if (existing) {
      idByCode.set(el.code, existing.id)
      const { error: updErr } = await client.from('framework_element')
        .update({ label: el.label, parent_id: parentId, sort: el.sort }).eq('id', existing.id)
      if (updErr) throw new Error(updErr.message)
    } else {
      const { data: created, error: insErr } = await client.from('framework_element')
        .insert({ framework_id: frameworkId, parent_id: parentId, code: el.code, label: el.label, sort: el.sort })
        .select('id').single()
      if (insErr) throw new Error(insErr.message)
      idByCode.set(el.code, created.id)
    }
  }
  return { frameworkId, elementCount: flat.length }
}

export async function importAllCcss(
  client: SupabaseClient,
): Promise<{ frameworks: number; elements: number }> {
  const frameworks = ccss as CcssFramework[]
  let elements = 0
  for (const fw of frameworks) {
    const res = await importFramework(client, fw)
    elements += res.elementCount
  }
  return { frameworks: frameworks.length, elements }
}
```

- [ ] **Step 2: Write the integration test**

Create `src/lib/frameworks/import.itest.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { createServiceClient } from '../db/client'
import { importAllCcss, importFramework } from './import'
import type { CcssFramework } from './ccss-types'

const client = createServiceClient()

describe('CCSS importer (integration)', () => {
  it('imports all bundled CCSS frameworks and is idempotent', async () => {
    const first = await importAllCcss(client)
    expect(first.frameworks).toBeGreaterThanOrEqual(2)
    expect(first.elements).toBeGreaterThan(0)

    // re-run: counts of rows in DB must not grow
    const { count: fwBefore } = await client.from('framework').select('*', { count: 'exact', head: true }).eq('source', 'ccss')
    const second = await importAllCcss(client)
    const { count: fwAfter } = await client.from('framework').select('*', { count: 'exact', head: true }).eq('source', 'ccss')
    expect(second.frameworks).toBe(first.frameworks)
    expect(fwAfter).toBe(fwBefore)
  })

  it('wires parent_id from the tree (nested elements have a parent)', async () => {
    const fw: CcssFramework = {
      name: 'ITest Nest FW', source: 'ccss', kind: 'standard', subject: 'Math',
      roots: [{ code: 'ROOT-X', label: 'root', children: [{ code: 'CHILD-X', label: 'child' }] }],
    }
    const { frameworkId } = await importFramework(client, fw)
    const { data: root } = await client.from('framework_element')
      .select('id').eq('framework_id', frameworkId).eq('code', 'ROOT-X').single()
    const { data: child } = await client.from('framework_element')
      .select('parent_id').eq('framework_id', frameworkId).eq('code', 'CHILD-X').single()
    expect(child!.parent_id).toBe(root!.id)
  })
})
```

- [ ] **Step 3: Run integration tests**

Run: `npm run test:integration`
Expected: all pass (previous 4 + these 2 = 6).

- [ ] **Step 4: Commit**

```bash
git add src/lib/frameworks/import.ts src/lib/frameworks/import.itest.ts
git commit -m "feat(frameworks): add idempotent CCSS importer"
```

---

### Task 5: Import-on-reset wiring (seed the CCSS frameworks)

**Files:**
- Create: `scripts/import-ccss.ts`
- Modify: `package.json` (add `db:import-ccss` script)

**Interfaces:**
- Consumes: `importAllCcss`, `createServiceClient`.
- Produces: a runnable script `npm run db:import-ccss` that loads `.env.local` and imports the bundled CCSS into the running local DB. (Documented manual step — not auto-run by `db reset`, since the importer is app code, not SQL.)

**Requires Docker + local Supabase + populated `.env.local`.**

- [ ] **Step 1: Write the script**

Create `scripts/import-ccss.ts`:

```ts
import { config } from 'dotenv'
config({ path: '.env.local' })

import { createServiceClient } from '../src/lib/db/client'
import { importAllCcss } from '../src/lib/frameworks/import'

async function main() {
  const client = createServiceClient()
  const res = await importAllCcss(client)
  console.log(`Imported ${res.frameworks} CCSS frameworks, ${res.elements} elements.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
```

- [ ] **Step 2: Add the script**

In `package.json` scripts add: `"db:import-ccss": "tsx scripts/import-ccss.ts"`. Install `tsx` as a dev dependency:

```bash
cd ~/curriculum-mapper
npm install --save-dev tsx
```

- [ ] **Step 3: Run the importer against local DB**

```bash
npm run db:import-ccss
```
Expected: prints `Imported 2 CCSS frameworks, N elements.` (N = total bundled elements). Re-running prints the same counts (idempotent), no errors.

- [ ] **Step 4: Verify in the DB**

```bash
docker exec supabase_db_curriculum-mapper psql -U postgres -d postgres -tA -c "select count(*) from framework where source='ccss';"
```
Expected: `2`.

- [ ] **Step 5: Commit**

```bash
git add scripts/import-ccss.ts package.json package-lock.json
git commit -m "feat(frameworks): add db:import-ccss runner script"
```

---

## Self-Review

**Spec coverage:**
- "Import CCSS ELA/Math (bundled dataset)" → Tasks 2 (dataset), 3 (transform), 4 (importer), 5 (runner) ✓.
- Frameworks as nested elements (domain→cluster→standard) → Task 3 flatten + Task 4 parent wiring ✓.
- Resolve Plan 2 deferral (course↔framework scoping) → Task 1 ✓.
- Idempotency (Global Constraint) → Task 4 upsert-by-code + Task 4 test asserting no row growth ✓.

**Placeholder scan:** none — concrete SQL/JSON/TS/commands throughout.

**Type consistency:** `CcssNode`/`CcssFramework` defined in Task 2, consumed unchanged in Tasks 3–4. `FlatElement` + `flattenNodes` defined in Task 3, consumed in Task 4. `importFramework`/`importAllCcss` defined in Task 4, consumed in Task 5. `loadCourseReportInputs` signature unchanged (Task 1 only changes its internals + adds the `course_framework` source).

**Note:** The bundled CCSS dataset is a curated accurate subset; the importer is generic so the full catalog can replace `src/data/ccss.json` later with no code change.
