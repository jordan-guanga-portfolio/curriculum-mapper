-- Widen framework.source: NGSS, C3 and the AP CEDs join CCSS and TfT.
alter table framework drop constraint if exists framework_source_check;
alter table framework add constraint framework_source_check
  check (source in ('ccss','ngss','c3','tft','ap','custom'));

-- Codes are unique within a framework. Required for batched upsert on import.
alter table framework_element
  add constraint framework_element_framework_id_code_key unique (framework_id, code);

-- Teachers write shorthand (`F-IF.4`); the official code (`HSF-IF.B.4`) stays
-- canonical and the shorthand resolves through here.
create table framework_element_alias (
  id uuid primary key default gen_random_uuid(),
  element_id uuid not null references framework_element(id) on delete cascade,
  alias text not null,
  created_at timestamptz not null default now(),
  unique (element_id, alias)
);

create index framework_element_alias_alias_idx on framework_element_alias (alias);

alter table framework_element_alias enable row level security;
revoke all on framework_element_alias from public;
revoke all on framework_element_alias from anon;
create policy framework_element_alias_authenticated_all on framework_element_alias
  for all to authenticated using (true) with check (true);
grant select, insert, update, delete on framework_element_alias to service_role;
grant select, insert, update, delete on framework_element_alias to authenticated;
