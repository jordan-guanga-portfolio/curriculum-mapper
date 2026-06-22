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
insert into framework_element (id, framework_id, parent_id, code, label, sort) values
  ('66666666-6666-6666-6666-666666666666', '55555555-5555-5555-5555-555555555555', null, 'A-SSE.1', 'Interpret expressions', 1),
  ('77777777-7777-7777-7777-777777777777', '55555555-5555-5555-5555-555555555555', null, 'A-SSE.2', 'Use structure', 2);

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
