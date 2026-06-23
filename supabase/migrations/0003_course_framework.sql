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
