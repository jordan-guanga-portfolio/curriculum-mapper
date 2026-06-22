-- Enable RLS and grant the authenticated role full access on every table via policy + explicit DML grant.
-- anon gets no policy and no grant => no access. Service role bypasses RLS by design.

do $$
declare t text;
begin
  foreach t in array array[
    'framework','framework_element','subject','course','term','unit',
    'assessment_type','assessment','alignment','assessment_map'
  ]
  loop
    -- Revoke default grants to lock out anon.
    execute format('revoke all on %I from public;', t);
    execute format('revoke all on %I from anon;', t);
    execute format('alter table %I enable row level security;', t);
    execute format(
      'create policy %I on %I for all to authenticated using (true) with check (true);',
      t || '_authenticated_all', t
    );
    -- service_role needs explicit SELECT/INSERT/UPDATE/DELETE so integration tests can seed data.
    execute format('grant select, insert, update, delete on %I to service_role;', t);
    -- authenticated needs explicit grant for its RLS policy to be effective.
    execute format('grant select, insert, update, delete on %I to authenticated;', t);
  end loop;
end $$;
