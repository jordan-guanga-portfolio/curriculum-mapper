# Foundation & Report Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold the Curriculum Mapper app and build its pure-logic report engine (coverage, assessment-alignment, formation) test-first, with no database required.

**Architecture:** A Next.js 16 + TypeScript project. The report engine is a set of pure functions in `src/lib/reports/` that operate on plain typed domain objects (defined in `src/lib/domain/`). Keeping the logic pure and DB-free makes it trivially unit-testable with fixtures; later plans add Supabase persistence and a data-access layer that produces these same domain objects. Tests run on Vitest.

**Tech Stack:** Next.js 16 (App Router, TypeScript), Tailwind CSS, shadcn/ui (added in a later UI plan), Vitest for unit tests. Node 24.

## Global Constraints

- Language: TypeScript, `strict` mode on.
- Test runner: Vitest. Test files live next to source as `*.test.ts`.
- Node version: 24 (already installed).
- No external network/credentials anywhere in this plan — pure logic only.
- Domain identifiers are `string` (UUIDs later; tests use simple string ids like `"e1"`).
- Frameworks have `kind`: `'standard' | 'disposition' | 'narrative'`. Only `standard` elements are subject to coverage/assessment checks; `disposition` elements feed the formation report; `narrative` elements are not evaluated by the engine.
- "Properly assessed" rule is config: `{ requiresSummative: boolean }`. Default `true`.

---

### Task 1: Scaffold the Next.js + TypeScript project with Vitest

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `src/lib/.gitkeep`
- Create: `src/lib/smoke.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: a working `npm test` command running Vitest; project layout under `src/`.

- [ ] **Step 1: Create the Next.js app non-interactively**

Run from the repo root (`~/curriculum-mapper`). The repo already contains `docs/` and `spike/`, so scaffold in place:

```bash
cd ~/curriculum-mapper
npx --yes create-next-app@latest . \
  --ts --app --src-dir --tailwind --eslint \
  --no-import-alias --use-npm --yes
```

If `create-next-app` refuses because the directory is non-empty, scaffold in a temp dir and copy in:

```bash
npx --yes create-next-app@latest /tmp/cm-scaffold --ts --app --src-dir --tailwind --eslint --no-import-alias --use-npm --yes
cp -R /tmp/cm-scaffold/. ~/curriculum-mapper/
rm -rf /tmp/cm-scaffold
```

- [ ] **Step 2: Add Vitest**

```bash
cd ~/curriculum-mapper
npm install --save-dev vitest
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

Add a `test` script to `package.json` (`"test": "vitest run"`, `"test:watch": "vitest"`).

- [ ] **Step 3: Write a smoke test**

Create `src/lib/smoke.test.ts`:

```ts
import { describe, it, expect } from 'vitest'

describe('smoke', () => {
  it('runs the test runner', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 4: Run the test, expect PASS**

Run: `npm test`
Expected: 1 passing test (`smoke > runs the test runner`).

- [ ] **Step 5: Commit**

```bash
cd ~/curriculum-mapper
git add -A
git commit -m "chore: scaffold Next.js + TypeScript project with Vitest"
```

---

### Task 2: Define the domain types

**Files:**
- Create: `src/lib/domain/types.ts`
- Test: `src/lib/domain/types.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces (exact types later tasks rely on):
  - `type FrameworkKind = 'standard' | 'disposition' | 'narrative'`
  - `interface FrameworkElement { id: string; frameworkId: string; parentId: string | null; code: string; label: string; kind: FrameworkKind }`
  - `interface Unit { id: string; termId: string; title: string }`
  - `interface Alignment { elementId: string; unitId: string }`
  - `interface AssessmentType { id: string; label: string; isSummative: boolean }`
  - `interface Assessment { id: string; unitId: string; typeId: string }`
  - `interface AssessmentMap { assessmentId: string; elementId: string }`
  - `interface AssessmentRule { requiresSummative: boolean }`

- [ ] **Step 1: Write the failing test**

Create `src/lib/domain/types.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import type { FrameworkElement, Assessment, AssessmentRule } from './types'

describe('domain types', () => {
  it('constructs well-formed domain objects', () => {
    const el: FrameworkElement = {
      id: 'e1', frameworkId: 'ccss-math', parentId: null,
      code: 'A-SSE.1', label: 'Interpret expressions', kind: 'standard',
    }
    const a: Assessment = { id: 'a1', unitId: 'u1', typeId: 't-quiz' }
    const rule: AssessmentRule = { requiresSummative: true }
    expect(el.kind).toBe('standard')
    expect(a.unitId).toBe('u1')
    expect(rule.requiresSummative).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/types.test.ts`
Expected: FAIL — cannot find module `./types`.

- [ ] **Step 3: Write the types**

Create `src/lib/domain/types.ts`:

```ts
export type FrameworkKind = 'standard' | 'disposition' | 'narrative'

export interface FrameworkElement {
  id: string
  frameworkId: string
  parentId: string | null
  code: string
  label: string
  kind: FrameworkKind
}

export interface Unit {
  id: string
  termId: string
  title: string
}

export interface Alignment {
  elementId: string
  unitId: string
}

export interface AssessmentType {
  id: string
  label: string
  isSummative: boolean
}

export interface Assessment {
  id: string
  unitId: string
  typeId: string
}

export interface AssessmentMap {
  assessmentId: string
  elementId: string
}

export interface AssessmentRule {
  requiresSummative: boolean
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/types.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/types.ts src/lib/domain/types.test.ts
git commit -m "feat: add curriculum domain types"
```

---

### Task 3: Coverage report

**Files:**
- Create: `src/lib/reports/coverage.ts`
- Test: `src/lib/reports/coverage.test.ts`

**Interfaces:**
- Consumes: `FrameworkElement`, `Alignment` from `../domain/types`.
- Produces:
  - `interface CoverageResult { taught: FrameworkElement[]; untaught: FrameworkElement[] }`
  - `function coverage(elements: FrameworkElement[], alignments: Alignment[]): CoverageResult`
  - Rule: only `kind === 'standard'` elements are considered. An element is **taught** if at least one `Alignment` references its id; otherwise **untaught**.

- [ ] **Step 1: Write the failing test**

Create `src/lib/reports/coverage.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { coverage } from './coverage'
import type { FrameworkElement, Alignment } from '../domain/types'

const std = (id: string): FrameworkElement => ({
  id, frameworkId: 'ccss', parentId: null, code: id, label: id, kind: 'standard',
})

describe('coverage', () => {
  it('splits standard elements into taught and untaught', () => {
    const elements = [std('e1'), std('e2'), std('e3')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const result = coverage(elements, alignments)
    expect(result.taught.map(e => e.id)).toEqual(['e1'])
    expect(result.untaught.map(e => e.id)).toEqual(['e2', 'e3'])
  })

  it('ignores non-standard elements', () => {
    const disposition: FrameworkElement = {
      id: 'd1', frameworkId: 'tft', parentId: null, code: 'JS', label: 'Justice Seeker', kind: 'disposition',
    }
    const result = coverage([disposition], [])
    expect(result.taught).toEqual([])
    expect(result.untaught).toEqual([])
  })

  it('counts an element taught if any alignment references it', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [
      { elementId: 'e1', unitId: 'u1' },
      { elementId: 'e1', unitId: 'u2' },
    ]
    expect(coverage(elements, alignments).taught.map(e => e.id)).toEqual(['e1'])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/reports/coverage.test.ts`
Expected: FAIL — cannot find module `./coverage`.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/reports/coverage.ts`:

```ts
import type { FrameworkElement, Alignment } from '../domain/types'

export interface CoverageResult {
  taught: FrameworkElement[]
  untaught: FrameworkElement[]
}

export function coverage(
  elements: FrameworkElement[],
  alignments: Alignment[],
): CoverageResult {
  const aligned = new Set(alignments.map(a => a.elementId))
  const standards = elements.filter(e => e.kind === 'standard')
  return {
    taught: standards.filter(e => aligned.has(e.id)),
    untaught: standards.filter(e => !aligned.has(e.id)),
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/reports/coverage.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/reports/coverage.ts src/lib/reports/coverage.test.ts
git commit -m "feat: add coverage report (taught vs untaught standards)"
```

---

### Task 4: Assessment-alignment report

**Files:**
- Create: `src/lib/reports/assessment-alignment.ts`
- Test: `src/lib/reports/assessment-alignment.test.ts`

**Interfaces:**
- Consumes: `FrameworkElement`, `Alignment`, `Assessment`, `AssessmentType`, `AssessmentMap`, `AssessmentRule` from `../domain/types`; `coverage` from `./coverage`.
- Produces:
  - `interface AssessmentAlignmentResult { assessed: FrameworkElement[]; taughtButUnassessed: FrameworkElement[] }`
  - `function assessmentAlignment(input: { elements: FrameworkElement[]; alignments: Alignment[]; assessments: Assessment[]; assessmentTypes: AssessmentType[]; assessmentMaps: AssessmentMap[]; rule: AssessmentRule }): AssessmentAlignmentResult`
  - Rule: among **taught** standard elements (reuse `coverage`), an element is **assessed** if it has ≥1 `AssessmentMap` to an assessment that satisfies the rule. When `rule.requiresSummative` is true, the mapped assessment's type must be `isSummative`. Otherwise any mapped assessment counts. Taught elements that are not assessed go in `taughtButUnassessed`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/reports/assessment-alignment.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { assessmentAlignment } from './assessment-alignment'
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap,
} from '../domain/types'

const std = (id: string): FrameworkElement => ({
  id, frameworkId: 'ccss', parentId: null, code: id, label: id, kind: 'standard',
})
const types: AssessmentType[] = [
  { id: 't-quiz', label: 'Quiz', isSummative: false },
  { id: 't-test', label: 'Unit Test', isSummative: true },
]

describe('assessmentAlignment', () => {
  it('flags taught skills with no assessment as unassessed', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments: [], assessmentTypes: types,
      assessmentMaps: [], rule: { requiresSummative: true },
    })
    expect(result.assessed).toEqual([])
    expect(result.taughtButUnassessed.map(e => e.id)).toEqual(['e1'])
  })

  it('requires a summative assessment when requiresSummative is true', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u1', typeId: 't-quiz' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: true },
    })
    // only a non-summative quiz maps -> still unassessed under the rule
    expect(result.taughtButUnassessed.map(e => e.id)).toEqual(['e1'])
  })

  it('counts a summative assessment as properly assessed', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u1', typeId: 't-test' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: true },
    })
    expect(result.assessed.map(e => e.id)).toEqual(['e1'])
    expect(result.taughtButUnassessed).toEqual([])
  })

  it('accepts any assessment when requiresSummative is false', () => {
    const elements = [std('e1')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const assessments: Assessment[] = [{ id: 'a1', unitId: 'u1', typeId: 't-quiz' }]
    const assessmentMaps: AssessmentMap[] = [{ assessmentId: 'a1', elementId: 'e1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments, assessmentTypes: types,
      assessmentMaps, rule: { requiresSummative: false },
    })
    expect(result.assessed.map(e => e.id)).toEqual(['e1'])
  })

  it('never flags an untaught skill (only taught skills are evaluated)', () => {
    const elements = [std('e1'), std('e2')]
    const alignments: Alignment[] = [{ elementId: 'e1', unitId: 'u1' }]
    const result = assessmentAlignment({
      elements, alignments, assessments: [], assessmentTypes: types,
      assessmentMaps: [], rule: { requiresSummative: true },
    })
    // e2 is untaught, so it must NOT appear in taughtButUnassessed
    expect(result.taughtButUnassessed.map(e => e.id)).toEqual(['e1'])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/reports/assessment-alignment.test.ts`
Expected: FAIL — cannot find module `./assessment-alignment`.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/reports/assessment-alignment.ts`:

```ts
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap, AssessmentRule,
} from '../domain/types'
import { coverage } from './coverage'

export interface AssessmentAlignmentResult {
  assessed: FrameworkElement[]
  taughtButUnassessed: FrameworkElement[]
}

export function assessmentAlignment(input: {
  elements: FrameworkElement[]
  alignments: Alignment[]
  assessments: Assessment[]
  assessmentTypes: AssessmentType[]
  assessmentMaps: AssessmentMap[]
  rule: AssessmentRule
}): AssessmentAlignmentResult {
  const { elements, alignments, assessments, assessmentTypes, assessmentMaps, rule } = input
  const taught = coverage(elements, alignments).taught

  const summativeTypeIds = new Set(
    assessmentTypes.filter(t => t.isSummative).map(t => t.id),
  )
  const assessmentById = new Map(assessments.map(a => [a.id, a]))

  // element id -> does it have a qualifying assessment?
  const qualifies = (elementId: string): boolean => {
    const maps = assessmentMaps.filter(m => m.elementId === elementId)
    for (const m of maps) {
      const a = assessmentById.get(m.assessmentId)
      if (!a) continue
      if (!rule.requiresSummative) return true
      if (summativeTypeIds.has(a.typeId)) return true
    }
    return false
  }

  const assessed: FrameworkElement[] = []
  const taughtButUnassessed: FrameworkElement[] = []
  for (const el of taught) {
    if (qualifies(el.id)) assessed.push(el)
    else taughtButUnassessed.push(el)
  }
  return { assessed, taughtButUnassessed }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/reports/assessment-alignment.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/reports/assessment-alignment.ts src/lib/reports/assessment-alignment.test.ts
git commit -m "feat: add assessment-alignment report (taught-but-unassessed)"
```

---

### Task 5: Formation report

**Files:**
- Create: `src/lib/reports/formation.ts`
- Test: `src/lib/reports/formation.test.ts`

**Interfaces:**
- Consumes: `FrameworkElement`, `Alignment`, `Unit` from `../domain/types`.
- Produces:
  - `interface FormationRow { element: FrameworkElement; unitIds: string[] }`
  - `interface FormationResult { used: FormationRow[]; unused: FrameworkElement[] }`
  - `function formation(elements: FrameworkElement[], alignments: Alignment[]): FormationResult`
  - Rule: only `kind === 'disposition'` elements. For each, list the unit ids it's aligned to. `used` = dispositions aligned to ≥1 unit (with their unit ids); `unused` = dispositions aligned to no unit.

- [ ] **Step 1: Write the failing test**

Create `src/lib/reports/formation.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { formation } from './formation'
import type { FrameworkElement, Alignment } from '../domain/types'

const disp = (id: string): FrameworkElement => ({
  id, frameworkId: 'tft', parentId: null, code: id, label: id, kind: 'disposition',
})
const std = (id: string): FrameworkElement => ({
  id, frameworkId: 'ccss', parentId: null, code: id, label: id, kind: 'standard',
})

describe('formation', () => {
  it('lists units each disposition appears in', () => {
    const elements = [disp('d1'), disp('d2')]
    const alignments: Alignment[] = [
      { elementId: 'd1', unitId: 'u1' },
      { elementId: 'd1', unitId: 'u2' },
    ]
    const result = formation(elements, alignments)
    expect(result.used).toEqual([{ element: elements[0], unitIds: ['u1', 'u2'] }])
    expect(result.unused.map(e => e.id)).toEqual(['d2'])
  })

  it('ignores non-disposition elements', () => {
    const result = formation([std('e1')], [{ elementId: 'e1', unitId: 'u1' }])
    expect(result.used).toEqual([])
    expect(result.unused).toEqual([])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/reports/formation.test.ts`
Expected: FAIL — cannot find module `./formation`.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/reports/formation.ts`:

```ts
import type { FrameworkElement, Alignment } from '../domain/types'

export interface FormationRow {
  element: FrameworkElement
  unitIds: string[]
}

export interface FormationResult {
  used: FormationRow[]
  unused: FrameworkElement[]
}

export function formation(
  elements: FrameworkElement[],
  alignments: Alignment[],
): FormationResult {
  const dispositions = elements.filter(e => e.kind === 'disposition')
  const used: FormationRow[] = []
  const unused: FrameworkElement[] = []
  for (const el of dispositions) {
    const unitIds = alignments.filter(a => a.elementId === el.id).map(a => a.unitId)
    if (unitIds.length > 0) used.push({ element: el, unitIds })
    else unused.push(el)
  }
  return { used, unused }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/reports/formation.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/reports/formation.ts src/lib/reports/formation.test.ts
git commit -m "feat: add formation report (disposition coverage across units)"
```

---

### Task 6: Report engine barrel + full-suite green

**Files:**
- Create: `src/lib/reports/index.ts`
- Test: (runs the whole suite)

**Interfaces:**
- Consumes: the three report modules.
- Produces: `src/lib/reports/index.ts` re-exporting `coverage`, `assessmentAlignment`, `formation` and their result types — the single import surface later plans (persistence, UI) use.

- [ ] **Step 1: Write the barrel**

Create `src/lib/reports/index.ts`:

```ts
export { coverage } from './coverage'
export type { CoverageResult } from './coverage'
export { assessmentAlignment } from './assessment-alignment'
export type { AssessmentAlignmentResult } from './assessment-alignment'
export { formation } from './formation'
export type { FormationRow, FormationResult } from './formation'
```

- [ ] **Step 2: Run the full suite**

Run: `npm test`
Expected: all tests PASS (smoke + types + coverage + assessment-alignment + formation = 12 tests).

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/reports/index.ts
git commit -m "feat: add report engine barrel export"
```

---

## Self-Review

**Spec coverage (this plan's slice):**
- Coverage report (untaught skills) → Task 3 ✓
- Assessment-alignment report (taught-but-unassessed, configurable summative rule) → Task 4 ✓
- Formation report (disposition coverage) → Task 5 ✓
- Pluggable framework `kind` driving which report evaluates an element → enforced in Tasks 3–5 ✓
- Project scaffold on the accreditation-app stack (Next.js + TS) → Task 1 ✓
- Deferred to later plans (correctly out of scope here): Supabase schema/RLS (Plan 2), CCSS import (Plan 3), export renderer (Plan 4), UI surfaces (Plan 5). The pure functions take plain arrays, so the data-access layer in Plan 2 just has to produce these domain objects.

**Placeholder scan:** none — every step has concrete code and commands.

**Type consistency:** `FrameworkElement`, `Alignment`, `Assessment`, `AssessmentType`, `AssessmentMap`, `AssessmentRule` are defined once in Task 2 and consumed unchanged in Tasks 3–6. `coverage()` is defined in Task 3 and reused by name in Task 4. Result type names (`CoverageResult`, `AssessmentAlignmentResult`, `FormationResult`, `FormationRow`) match between definition and the barrel in Task 6.
