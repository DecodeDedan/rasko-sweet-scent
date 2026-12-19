-- ============================================================================
-- Parvifolia, Globulus, Gunni and Cinerea are graded by length too.
--
-- Project owner, 2026-12-19: the varieties listed without lengths follow the
-- graded ones. They take 80, 70, 60, 55 and 50 cm in both forms, the grades
-- Baby Blue and Silver Dollar share. (45 and 40 cm stay with Baby Blue
-- standard, the only one listed with them.)
--
-- The ungraded products migration 20261219000100 created become the 80 cm
-- grade, so no product is deleted.
-- ============================================================================

update public.products p
   set sku = p.sku || '-80', name = p.name || ' 80 cm', length_cm = 80
 where p.deleted_at is null
   and p.length_cm is null
   and p.sku in ('PAR-SPR', 'PAR-STD', 'GLO-SPR', 'GLO-STD', 'GUN-SPR', 'GUN-STD', 'CIN-SPR', 'CIN-STD')
   and not exists (
     select 1 from public.products other
      where other.deleted_at is null and upper(other.sku) = p.sku || '-80'
   );

with wanted as (
  select c.id as category_id, f.form, l.length_cm,
         c.name || ' ' || f.form || ' ' || l.length_cm || ' cm' as name,
         v.code || f.code || l.length_cm as sku
    from (values ('parvifolia', 'PAR'), ('globulus', 'GLO'), ('gunni', 'GUN'), ('cinerea', 'CIN'))
           as v (variety, code)
    join public.categories c on lower(c.name) = v.variety and c.deleted_at is null
    cross join (values ('spray', '-SPR-'), ('standard', '-STD-')) as f (form, code)
    cross join unnest(array[80, 70, 60, 55, 50]) as l (length_cm)
)
insert into public.products (sku, name, category_id, stem_form, length_cm, unit)
select w.sku, w.name, w.category_id, w.form, w.length_cm, 'stem'
  from wanted w
 where not exists (
   select 1 from public.products p
    where p.deleted_at is null and (upper(p.sku) = w.sku or lower(p.name) = lower(w.name))
 );
