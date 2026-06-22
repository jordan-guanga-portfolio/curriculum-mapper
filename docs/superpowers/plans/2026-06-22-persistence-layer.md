# Persistence Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Supabase persistence — schema, RLS, and a data-access layer that loads a course's curriculum into the exact domain arrays the report engine already consumes.

**Architecture:** Local Supabase (Postgres) holds the curriculum tables from the spec's data model. A thin data-access layer in `src/lib/db/` has two halves: pure row→domain mapper functions (unit-tested, no database) and query functions that fetch rows via the Supabase client and return the report engine's input shapes (integration-tested against local Supabase). The report engine from Plan 1 is untouched — this plan only feeds it.

**Tech Stack:** Supabase CLI (local Postgres via Docker), `@supabase/supabase-js`, Vitest (unit + a separate integration config), `dotenv` for loading local env into integration tests.

## Global Constraints

- TypeScript `strict`. Unit test files: `*.test.ts` (run by `npm test`, no Docker). Integration test files: `*.itest.ts` (run by `npm run test:integration`, require local Supabase).
- Domain types are unchanged from Plan 1 (`src/lib/domain/types.ts`): `FrameworkElement`, `Alignment`, `Assessment`, `AssessmentType`, `AssessmentMap`. Mappers MUST return exactly these shapes (camelCase).
- Database columns are `snake_case`; primary keys are `uuid` defaulting to `gen_random_uuid()`; every table has `created_at timestamptz default now()`.
- `framework.kind` ∈ `('standard','disposition','narrative')`; `framework.source` ∈ `('ccss','tft','custom')`; `term.kind` ∈ `('quarter','semester')` — enforced by CHECK constraints.
- RLS is ENABLED on every table. Policy for this plan: the `authenticated` role gets full access; `anon` gets none. (Role-based admin/editor refinement is deferred to the UI/auth plan — do not build it here. YAGNI.)
- No real users exist yet, so `supabase db reset` is safe locally. (Once real users exist, migrations must be additive — but that constraint is for later plans.)
- Env var names: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

**Docker note:** Tasks 2, 3, 5, 6 require Docker running and `supabase start`. Tasks 1 and 4 do not.

---

### Task 1: Initialize Supabase and add dependencies

**Files:**
- Create: `supabase/config.toml` (via `supabase init`)
- Create: `.env.example`
- Create: `src/lib/db/.gitkeep`
- Modify: `package.json` (deps + `test:integration` script)
- Create: `vitest.config.ts` (modify to exclude `*.itest.ts`), `vitest.integration.config.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `npm run test:integration` script; an env contract documented in `.env.example`; `src/lib/db/` directory.

- [ ] **Step 1: Initialize Supabase (no Docker needed)**

```bash
cd ~/curriculum-mapper
supabase init
```
If it prompts about generating VS Code settings or Deno, answer no.

- [ ] **Step 2: Add dependencies**

```bash
npm install @supabase/supabase-js
npm install --save-dev dotenv
```

- [ ] **Step 3: Split unit vs integration test configs**

Replace `vitest.config.ts` with:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['src/**/*.itest.ts', 'node_modules/**'],
  },
})
```

Create `vitest.integration.config.ts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.itest.ts'],
    setupFiles: ['src/test/load-env.ts'],
    fileParallelism: false,
  },
})
```

Create `src/test/load-env.ts`:

```ts
import { config } from 'dotenv'
config({ path: '.env.local' })
```

- [ ] **Step 4: Add the integration test script**

In `package.json` scripts, add: `"test:integration": "vitest run --config vitest.integration.config.ts"`.

- [ ] **Step 5: Document the env contract**

Create `.env.example`:

```
# Local Supabase (from `supabase status`). Real values go in .env.local (gitignored).
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Create `src/lib/db/.gitkeep` (empty).

- [ ] **Step 6: Verify unit tests still pass and integration runner is wired**

Run: `npm test`
Expected: the existing 14 tests pass (no `*.itest.ts` exist yet, so the exclude is a no-op).

Run: `npm run test:integration`
Expected: Vitest runs and reports "no test files found" (exit 0 or a clear no-tests message) — this confirms the config loads. It must NOT error on the dotenv setup.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: initialize Supabase, split unit/integration test configs"
```

---

### Task 2: Schema migration

**Files:**
- Create: `supabase/migrations/0001_init_schema.sql`

**Interfaces:**
- Consumes: nothing.
- Produces: the 10 curriculum tables. Later tasks query: `framework`, `framework_element`, `subject`, `course`, `term`, `unit`, `assessment_type`, `assessment`, `alignment`, `assessment_map` with the columns below.

**Requires Docker running.**

- [ ] **Step 1: Write the schema migration**

Create `supabase/migrations/0001_init_schema.sql`:

```sql
-- Frameworks: pluggable alignment frameworks (CCSS, TfT, custom)
create table framework (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('standard','disposition','narrative')),
  source text not null check (source in ('ccss','tft','custom')),
  created_at timestamptz not null default now()
);

create table framework_element (
  id uuid primary key default gen_random_uuid(),
  framework_id uuid not null references framework(id) on delete cascade,
  parent_id uuid references framework_element(id) on delete cascade,
  code text not null,
  label text not null,
  description text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table subject (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table course (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subject(id) on delete cascade,
  name text not null,
  year text not null,
  created_at timestamptz not null default now()
);

create table term (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references course(id) on delete cascade,
  label text not null,
  kind text not null check (kind in ('quarter','semester')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table unit (
  id uuid primary key default gen_random_uuid(),
  term_id uuid not null references term(id) on delete cascade,
  title text not null,
  deep_hope text not null default '',
  storyline text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table assessment_type (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  is_summative boolean not null default false,
  created_at timestamptz not null default now()
);

create table assessment (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references unit(id) on delete cascade,
  title text not null,
  type_id uuid not null references assessment_type(id),
  created_at timestamptz not null default now()
);

create table alignment (
  id uuid primary key default gen_random_uuid(),
  element_id uuid not null references framework_element(id) on delete cascade,
  unit_id uuid not null references unit(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (element_id, unit_id)
);

create table assessment_map (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references assessment(id) on delete cascade,
  element_id uuid not null references framework_element(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (assessment_id, element_id)
);

create index on framework_element (framework_id);
create index on term (course_id);
create index on unit (term_id);
create index on assessment (unit_id);
create index on alignment (unit_id);
create index on assessment_map (assessment_id);
```

- [ ] **Step 2: Start Supabase and apply the migration**

```bash
cd ~/curriculum-mapper
supabase start
```
`supabase start` applies all migrations to the fresh local DB. Wait for it to finish (it prints the API URL and keys).

- [ ] **Step 3: Verify all 10 tables exist**

Run:
```bash
supabase db diff --schema public 2>/dev/null; \
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" -c "select count(*) as tables from information_schema.tables where table_schema='public' and table_name in ('framework','framework_element','subject','course','term','unit','assessment_type','assessment','alignment','assessment_map');"
```
Expected: `tables` = `10`.

If `psql` is unavailable, instead run:
```bash
supabase status -o env --override-name api.url=URL --override-name auth.service_role_key=KEY >/dev/null 2>&1; \
echo "verify via Studio: open the API URL's Studio and confirm 10 tables in the public schema"
```
(Prefer the `psql` check; only fall back if `psql` is genuinely missing.)

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0001_init_schema.sql
git commit -m "feat(db): add curriculum schema migration"
```

---

### Task 3: Row-level security policies

**Files:**
- Create: `supabase/migrations/0002_rls.sql`

**Interfaces:**
- Consumes: tables from Task 2.
- Produces: RLS enabled on all 10 tables; `authenticated` full access; `anon` denied.

**Requires Docker running.**

- [ ] **Step 1: Write the RLS migration**

Create `supabase/migrations/0002_rls.sql`:

```sql
-- Enable RLS and grant the authenticated role full access on every table.
-- anon gets no policy => no access. Service role bypasses RLS by design.

do $$
declare t text;
begin
  foreach t in array array[
    'framework','framework_element','subject','course','term','unit',
    'assessment_type','assessment','alignment','assessment_map'
  ]
  loop
    execute format('alter table %I enable row level security;', t);
    execute format(
      'create policy %I on %I for all to authenticated using (true) with check (true);',
      t || '_authenticated_all', t
    );
  end loop;
end $$;
```

- [ ] **Step 2: Apply the migration**

```bash
supabase db reset
```
(Safe — no real users. `db reset` re-applies 0001 then 0002 from scratch.)

- [ ] **Step 3: Verify RLS is on and anon is blocked**

Run:
```bash
DBURL="$(supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')"
psql "$DBURL" -c "select tablename from pg_tables where schemaname='public' and rowsecurity=false and tablename in ('framework','framework_element','subject','course','term','unit','assessment_type','assessment','alignment','assessment_map');"
```
Expected: zero rows (every table has RLS on).

```bash
psql "$DBURL" -c "select count(*) from pg_policies where schemaname='public';"
```
Expected: `10` (one policy per table).

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0002_rls.sql
git commit -m "feat(db): enable RLS with authenticated-only access"
```

---

### Task 4: Row types and pure mappers

**Files:**
- Create: `src/lib/db/rows.ts`
- Create: `src/lib/db/mappers.ts`
- Test: `src/lib/db/mappers.test.ts`

**Interfaces:**
- Consumes: domain types from `../domain/types`.
- Produces:
  - Row interfaces in `rows.ts`: `FrameworkElementRow`, `AlignmentRow`, `AssessmentRow`, `AssessmentTypeRow`, `AssessmentMapRow` (snake_case fields mirroring the DB columns the queries select).
  - Mapper functions in `mappers.ts`:
    - `mapFrameworkElement(row: FrameworkElementRow): FrameworkElement`
    - `mapAlignment(row: AlignmentRow): Alignment`
    - `mapAssessment(row: AssessmentRow): Assessment`
    - `mapAssessmentType(row: AssessmentTypeRow): AssessmentType`
    - `mapAssessmentMap(row: AssessmentMapRow): AssessmentMap`

**No Docker needed.**

- [ ] **Step 1: Write the row types**

Create `src/lib/db/rows.ts`:

```ts
import type { FrameworkKind } from '../domain/types'

export interface FrameworkElementRow {
  id: string
  framework_id: string
  parent_id: string | null
  code: string
  label: string
  kind: FrameworkKind
}

export interface AlignmentRow {
  element_id: string
  unit_id: string
}

export interface AssessmentRow {
  id: string
  unit_id: string
  type_id: string
}

export interface AssessmentTypeRow {
  id: string
  label: string
  is_summative: boolean
}

export interface AssessmentMapRow {
  assessment_id: string
  element_id: string
}
```

- [ ] **Step 2: Write the failing mapper test**

Create `src/lib/db/mappers.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import {
  mapFrameworkElement, mapAlignment, mapAssessment, mapAssessmentType, mapAssessmentMap,
} from './mappers'

describe('mappers', () => {
  it('maps a framework_element row to a domain FrameworkElement', () => {
    expect(mapFrameworkElement({
      id: 'e1', framework_id: 'f1', parent_id: null,
      code: 'A-SSE.1', label: 'Interpret', kind: 'standard',
    })).toEqual({
      id: 'e1', frameworkId: 'f1', parentId: null,
      code: 'A-SSE.1', label: 'Interpret', kind: 'standard',
    })
  })

  it('preserves a non-null parent_id', () => {
    expect(mapFrameworkElement({
      id: 'e2', framework_id: 'f1', parent_id: 'e1',
      code: 'c', label: 'l', kind: 'disposition',
    }).parentId).toBe('e1')
  })

  it('maps an alignment row', () => {
    expect(mapAlignment({ element_id: 'e1', unit_id: 'u1' }))
      .toEqual({ elementId: 'e1', unitId: 'u1' })
  })

  it('maps an assessment row', () => {
    expect(mapAssessment({ id: 'a1', unit_id: 'u1', type_id: 't1' }))
      .toEqual({ id: 'a1', unitId: 'u1', typeId: 't1' })
  })

  it('maps an assessment_type row (is_summative -> isSummative)', () => {
    expect(mapAssessmentType({ id: 't1', label: 'Test', is_summative: true }))
      .toEqual({ id: 't1', label: 'Test', isSummative: true })
  })

  it('maps an assessment_map row', () => {
    expect(mapAssessmentMap({ assessment_id: 'a1', element_id: 'e1' }))
      .toEqual({ assessmentId: 'a1', elementId: 'e1' })
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/lib/db/mappers.test.ts`
Expected: FAIL — cannot find module `./mappers`.

- [ ] **Step 4: Write the mappers**

Create `src/lib/db/mappers.ts`:

```ts
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap,
} from '../domain/types'
import type {
  FrameworkElementRow, AlignmentRow, AssessmentRow, AssessmentTypeRow, AssessmentMapRow,
} from './rows'

export function mapFrameworkElement(row: FrameworkElementRow): FrameworkElement {
  return {
    id: row.id,
    frameworkId: row.framework_id,
    parentId: row.parent_id,
    code: row.code,
    label: row.label,
    kind: row.kind,
  }
}

export function mapAlignment(row: AlignmentRow): Alignment {
  return { elementId: row.element_id, unitId: row.unit_id }
}

export function mapAssessment(row: AssessmentRow): Assessment {
  return { id: row.id, unitId: row.unit_id, typeId: row.type_id }
}

export function mapAssessmentType(row: AssessmentTypeRow): AssessmentType {
  return { id: row.id, label: row.label, isSummative: row.is_summative }
}

export function mapAssessmentMap(row: AssessmentMapRow): AssessmentMap {
  return { assessmentId: row.assessment_id, elementId: row.element_id }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/lib/db/mappers.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add src/lib/db/rows.ts src/lib/db/mappers.ts src/lib/db/mappers.test.ts
git commit -m "feat(db): add row types and pure row->domain mappers"
```

---

### Task 5: Supabase client factory and course-report query

**Files:**
- Create: `src/lib/db/client.ts`
- Create: `src/lib/db/queries.ts`
- Test: `src/lib/db/queries.itest.ts`

**Interfaces:**
- Consumes: mappers from `./mappers`; the Supabase client.
- Produces:
  - `createServiceClient(): SupabaseClient` in `client.ts` (reads `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`; throws if missing).
  - `loadCourseReportInputs(client: SupabaseClient, courseId: string): Promise<ReportInputs>` in `queries.ts`, where
    `interface ReportInputs { elements: FrameworkElement[]; alignments: Alignment[]; assessments: Assessment[]; assessmentTypes: AssessmentType[]; assessmentMaps: AssessmentMap[] }`.
    This is exactly the shape `assessmentAlignment` consumes (minus `rule`), and `elements`+`alignments` feed `coverage`/`formation`.

**Requires Docker running + local Supabase started.**

- [ ] **Step 1: Write the client factory**

Create `src/lib/db/client.ts`:

```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export function createServiceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Missing env: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required')
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
```

- [ ] **Step 2: Write the query function**

Create `src/lib/db/queries.ts`:

```ts
import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  FrameworkElement, Alignment, Assessment, AssessmentType, AssessmentMap,
} from '../domain/types'
import {
  mapFrameworkElement, mapAlignment, mapAssessment, mapAssessmentType, mapAssessmentMap,
} from './mappers'

export interface ReportInputs {
  elements: FrameworkElement[]
  alignments: Alignment[]
  assessments: Assessment[]
  assessmentTypes: AssessmentType[]
  assessmentMaps: AssessmentMap[]
}

async function selectOrThrow<T>(promise: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await promise
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function loadCourseReportInputs(
  client: SupabaseClient,
  courseId: string,
): Promise<ReportInputs> {
  const terms = await selectOrThrow(client.from('term').select('id').eq('course_id', courseId))
  const termIds = terms.map((t: { id: string }) => t.id)

  const unitRows = termIds.length
    ? await selectOrThrow(client.from('unit').select('id').in('term_id', termIds))
    : []
  const unitIds = unitRows.map((u: { id: string }) => u.id)

  const elementRows = await selectOrThrow(
    client.from('framework_element').select('id, framework_id, parent_id, code, label, kind'),
  )
  const typeRows = await selectOrThrow(
    client.from('assessment_type').select('id, label, is_summative'),
  )
  const alignmentRows = unitIds.length
    ? await selectOrThrow(client.from('alignment').select('element_id, unit_id').in('unit_id', unitIds))
    : []
  const assessmentRows = unitIds.length
    ? await selectOrThrow(client.from('assessment').select('id, unit_id, type_id').in('unit_id', unitIds))
    : []
  const assessmentIds = assessmentRows.map((a: { id: string }) => a.id)
  const mapRows = assessmentIds.length
    ? await selectOrThrow(client.from('assessment_map').select('assessment_id, element_id').in('assessment_id', assessmentIds))
    : []

  return {
    elements: elementRows.map(mapFrameworkElement),
    alignments: alignmentRows.map(mapAlignment),
    assessments: assessmentRows.map(mapAssessment),
    assessmentTypes: typeRows.map(mapAssessmentType),
    assessmentMaps: mapRows.map(mapAssessmentMap),
  }
}
```

- [ ] **Step 3: Populate `.env.local` from local Supabase**

```bash
cd ~/curriculum-mapper
supabase status -o env \
  --override-name api.url=NEXT_PUBLIC_SUPABASE_URL \
  --override-name auth.anon_key=NEXT_PUBLIC_SUPABASE_ANON_KEY \
  --override-name auth.service_role_key=SUPABASE_SERVICE_ROLE_KEY \
  > .env.local
```
Confirm `.env.local` has the three vars with values. (`.env.local` is gitignored.)

- [ ] **Step 4: Write the integration test**

Create `src/lib/db/queries.itest.ts`:

```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { createServiceClient } from './client'
import { loadCourseReportInputs } from './queries'

describe('loadCourseReportInputs (integration)', () => {
  const client = createServiceClient()
  let courseId: string

  beforeAll(async () => {
    // Build a tiny isolated course graph for this test.
    const { data: subj } = await client.from('subject').insert({ name: 'ITest Subject' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'ITest Course', year: '2026' }).select('id').single()
    courseId = course!.id
    const { data: term } = await client.from('term')
      .insert({ course_id: courseId, label: 'Q1', kind: 'quarter', sort: 1 }).select('id').single()
    const { data: unit } = await client.from('unit')
      .insert({ term_id: term!.id, title: 'Unit 1', sort: 1 }).select('id').single()
    const { data: fw } = await client.from('framework')
      .insert({ name: 'ITest CCSS', kind: 'standard', source: 'ccss' }).select('id').single()
    const { data: el } = await client.from('framework_element')
      .insert({ framework_id: fw!.id, parent_id: null, code: 'X.1', label: 'Skill X', kind: 'standard', sort: 1 })
      .select('id').single()
    await client.from('alignment').insert({ element_id: el!.id, unit_id: unit!.id })
    const { data: type } = await client.from('assessment_type')
      .insert({ label: 'ITest Test', is_summative: true }).select('id').single()
    const { data: asmt } = await client.from('assessment')
      .insert({ unit_id: unit!.id, title: 'Final', type_id: type!.id }).select('id').single()
    await client.from('assessment_map').insert({ assessment_id: asmt!.id, element_id: el!.id })
  })

  it('loads the course graph into report-input shape', async () => {
    const inputs = await loadCourseReportInputs(client, courseId)
    // alignments/assessments are scoped to this course's units
    expect(inputs.alignments).toContainEqual({ elementId: expect.any(String), unitId: expect.any(String) })
    expect(inputs.assessments.length).toBeGreaterThanOrEqual(1)
    // the standard element we created is in the global elements list
    expect(inputs.elements.some(e => e.code === 'X.1' && e.kind === 'standard')).toBe(true)
    // a summative type exists
    expect(inputs.assessmentTypes.some(t => t.isSummative)).toBe(true)
    // assessment_map links the assessment to the element
    expect(inputs.assessmentMaps.length).toBeGreaterThanOrEqual(1)
  })

  it('returns empty alignment/assessment arrays for a course with no terms', async () => {
    const { data: subj } = await client.from('subject').insert({ name: 'Empty Subj' }).select('id').single()
    const { data: course } = await client.from('course')
      .insert({ subject_id: subj!.id, name: 'Empty Course', year: '2026' }).select('id').single()
    const inputs = await loadCourseReportInputs(client, course!.id)
    expect(inputs.alignments).toEqual([])
    expect(inputs.assessments).toEqual([])
  })
})
```

- [ ] **Step 5: Run the integration test**

Run: `npm run test:integration`
Expected: PASS (2 tests). If it errors with "Missing env", re-check Step 3 produced a valid `.env.local`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/db/client.ts src/lib/db/queries.ts src/lib/db/queries.itest.ts
git commit -m "feat(db): add service client and course report-inputs query"
```

---

### Task 6: Seed data and end-to-end report integration

**Files:**
- Create: `supabase/seed.sql`
- Test: `src/lib/db/report-e2e.itest.ts`

**Interfaces:**
- Consumes: `loadCourseReportInputs` from `./queries`; `coverage`, `assessmentAlignment`, `formation` from `../reports`.
- Produces: a deterministic seed (a named demo course) and an end-to-end test proving the DB → report-engine seam.

**Requires Docker running + local Supabase started.**

- [ ] **Step 1: Write the seed**

Create `supabase/seed.sql` (deterministic ids so the test can target them):

```sql
-- Deterministic demo data for end-to-end report testing.
insert into subject (id, name) values
  ('11111111-1111-1111-1111-111111111111', 'Mathematics');

insert into course (id, subject_id, name, year) values
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Algebra I', '2026');

insert into term (id, course_id, label, kind, sort) values
  ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Quarter 1', 'quarter', 1);

insert into unit (id, term_id, title, sort) values
  ('44444444-4444-4444-4444-444444444444', '33333333-3333-3333-3333-333333333333', 'Expressions', 1);

insert into framework (id, name, kind, source) values
  ('55555555-5555-5555-5555-555555555555', 'CCSS Math', 'standard', 'ccss');

-- two standards: one taught+assessed, one untaught
insert into framework_element (id, framework_id, parent_id, code, label, kind, sort) values
  ('66666666-6666-6666-6666-666666666666', '55555555-5555-5555-5555-555555555555', null, 'A-SSE.1', 'Interpret expressions', 'standard', 1),
  ('77777777-7777-7777-7777-777777777777', '55555555-5555-5555-5555-555555555555', null, 'A-SSE.2', 'Use structure', 'standard', 2);

-- align only A-SSE.1 to the unit (A-SSE.2 is therefore untaught)
insert into alignment (element_id, unit_id) values
  ('66666666-6666-6666-6666-666666666666', '44444444-4444-4444-4444-444444444444');

insert into assessment_type (id, label, is_summative) values
  ('88888888-8888-8888-8888-888888888888', 'Unit Test', true);

insert into assessment (id, unit_id, title, type_id) values
  ('99999999-9999-9999-9999-999999999999', '44444444-4444-4444-4444-444444444444', 'Expressions Test', '88888888-8888-8888-8888-888888888888');

-- assess A-SSE.1 with the summative test
insert into assessment_map (assessment_id, element_id) values
  ('99999999-9999-9999-9999-999999999999', '66666666-6666-6666-6666-666666666666');
```

- [ ] **Step 2: Apply the seed**

```bash
supabase db reset
```
`db reset` re-runs migrations then `seed.sql`.

- [ ] **Step 3: Write the end-to-end test**

Create `src/lib/db/report-e2e.itest.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { createServiceClient } from './client'
import { loadCourseReportInputs } from './queries'
import { coverage, assessmentAlignment } from '../reports'

const ALGEBRA_I = '22222222-2222-2222-2222-222222222222'

describe('DB -> report engine (e2e, seeded Algebra I)', () => {
  const client = createServiceClient()

  it('reports A-SSE.2 untaught and A-SSE.1 taught+assessed', async () => {
    const inputs = await loadCourseReportInputs(client, ALGEBRA_I)

    const cov = coverage(inputs.elements, inputs.alignments)
    expect(cov.untaught.some(e => e.code === 'A-SSE.2')).toBe(true)
    expect(cov.taught.some(e => e.code === 'A-SSE.1')).toBe(true)

    const aa = assessmentAlignment({
      elements: inputs.elements,
      alignments: inputs.alignments,
      assessments: inputs.assessments,
      assessmentTypes: inputs.assessmentTypes,
      assessmentMaps: inputs.assessmentMaps,
      rule: { requiresSummative: true },
    })
    expect(aa.assessed.some(e => e.code === 'A-SSE.1')).toBe(true)
    expect(aa.taughtButUnassessed.some(e => e.code === 'A-SSE.1')).toBe(false)
  })
})
```

- [ ] **Step 4: Run the e2e test**

Run: `npm run test:integration`
Expected: PASS (this file's 1 test, plus Task 5's 2 tests = 3 integration tests total).

- [ ] **Step 5: Commit**

```bash
git add supabase/seed.sql src/lib/db/report-e2e.itest.ts
git commit -m "feat(db): add demo seed and DB->report engine e2e test"
```

---

## Self-Review

**Spec coverage:**
- Data model tables (framework, framework_element with self-nesting parent_id, subject, course, term, unit, assessment_type, assessment, alignment, assessment_map) → Task 2 ✓ (matches spec "Data model"; `folder_sync` and `schoology_section_id` correctly absent).
- RLS enabled (spec: "Supabase Auth + RLS") → Task 3 ✓; admin/editor role split explicitly deferred per Global Constraints (spec lists it but it belongs with auth/UI — flagged, not silently dropped).
- Data-access layer producing the report engine's domain arrays (spec: "a data-access layer that produces these same domain objects") → Tasks 4–5 ✓.
- End-to-end proof that DB feeds coverage/assessment-alignment (spec "Payoff — three computed views") → Task 6 ✓.
- Formation report: fed by the same `elements`+`alignments` arrays `loadCourseReportInputs` returns; no extra query needed (dispositions are framework_elements). Covered implicitly; no separate task required.

**Placeholder scan:** none — every step has concrete SQL/TS/commands.

**Type consistency:** `ReportInputs` (Task 5) fields exactly match `assessmentAlignment`'s input object from Plan 1 (`elements`, `alignments`, `assessments`, `assessmentTypes`, `assessmentMaps`). Mapper names are identical between Task 4 definition and Task 5 usage (`mapFrameworkElement`, `mapAlignment`, `mapAssessment`, `mapAssessmentType`, `mapAssessmentMap`). Row interface names match between `rows.ts` (Task 4) and the row shapes selected in `queries.ts` (Task 5).

**Note on test isolation:** Task 5's integration test inserts its own rows and does not depend on the seed; Task 6's e2e test depends on the seed's deterministic UUIDs. Both run under `npm run test:integration` with `fileParallelism: false` so they don't race on shared tables.
