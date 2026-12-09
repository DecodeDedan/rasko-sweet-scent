-- ============================================================================
-- The pack house has its own name (owner, 2026-12-09): "Rasko Packhouse".
--
-- It heads the pack house report the way the buyer's sheet is headed with
-- its pack house ("KABUKU PACKHOUSE"). A business fact, so it lives in company
-- settings and is changed from Settings, not from code.
-- ============================================================================

alter table public.company_settings
  add column packhouse_name text not null default 'Rasko Packhouse'
    check (length(btrim(packhouse_name)) between 1 and 60);

comment on column public.company_settings.packhouse_name is
  'Name printed at the head of the pack house report. Owner, 2026-12-09.';
