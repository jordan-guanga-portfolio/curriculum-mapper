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
