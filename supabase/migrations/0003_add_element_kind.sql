-- Add kind column to framework_element so each element records whether it is
-- a standard, disposition, or narrative element (mirrors framework.kind).
alter table framework_element
  add column kind text not null default 'standard'
    check (kind in ('standard','disposition','narrative'));
