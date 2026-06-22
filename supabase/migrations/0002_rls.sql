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
