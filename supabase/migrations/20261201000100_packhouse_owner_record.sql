-- ============================================================================
-- The pack house is the owner's record, not the client's (owner, 2026-12-01).
--
-- The pack house is where Rasko's stems are counted in, checked at a primary
-- and a secondary QC pass, and packed. Its intake sheet (the "Outgrower product
-- quality check & receipt confirmation" layout) is kept by the owner, who may
-- choose to share it with one client as a report. So:
--
--   client_id   optional: the client the work was for, when there is one. A
--               session with no client is still a complete record; only
--               turning accepted stems into an order needs a client.
--   duty_clerk  "Filled by duty clerk" on the sheet.
--   product     "PRODUCT" on the sheet; the farm grows eucalyptus.
--
-- "Other remarks" on the sheet is the existing notes column.
-- ============================================================================

alter table public.packhouse_deliveries
  alter column client_id drop not null;

alter table public.packhouse_deliveries
  add column duty_clerk text check (duty_clerk is null or length(duty_clerk) <= 120),
  add column product    text not null default 'Eucalyptus'
                        check (length(btrim(product)) between 1 and 60);

comment on column public.packhouse_deliveries.client_id is
  'The client this pack house work was for, if any. Optional since 2026-12-01: the record is the owner''s; a client sees only a report the owner chooses to share.';

-- Settling into an order still needs a buyer.
alter table public.packhouse_deliveries
  add constraint packhouse_order_has_client
  check (order_id is null or client_id is not null) not valid;
alter table public.packhouse_deliveries
  validate constraint packhouse_order_has_client;
