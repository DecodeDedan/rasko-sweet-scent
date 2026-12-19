-- ============================================================================
-- Stem length grades, and two new varieties: Silver Dollar and Cinerea.
--
-- Project owner, 2026-12-19, as a written list. A length grade is priced and
-- counted on its own, exactly like standard and spray (migration
-- 20260926000100), so "Baby Blue spray 80 cm" is its own product and the
-- length is a column on it rather than text inside the name.
--
-- Prices are not part of the list: the owner sets them in the app. Each new
-- product therefore starts at 0, which the app shows as "Not set" and refuses
-- to fill into an order.
--
-- Parvifolia, Globulus, Gunni and Cinerea were listed without lengths. They
-- get one standard and one spray product with no length, which the app shows as
-- "Not graded".
-- ============================================================================

alter table public.products
  add column length_cm smallint check (length_cm between 10 and 200);

comment on column public.products.length_cm is
  'Stem length grade in centimetres. Null when the product is not graded by length.';

insert into public.categories (name, slug, is_vatable, position)
select v.name, v.slug, true, v.position
from (values
  ('Silver Dollar', 'silver_dollar', 2),
  ('Cinerea',       'cinerea',       6)
) as v (name, slug, position)
where not exists (
  select 1 from public.categories c
   where c.deleted_at is null and (lower(c.name) = lower(v.name) or c.slug = v.slug)
);

-- The catalogue reads in the order of the owner's list.
update public.categories c
   set position = v.position
  from (values
    ('baby blue', 1), ('silver dollar', 2), ('parvifolia', 3),
    ('globulus', 4), ('gunni', 5), ('cinerea', 6)
  ) as v (name, position)
 where lower(c.name) = v.name and c.deleted_at is null and c.position is distinct from v.position;

with grades (variety, code, form, lengths) as (
  values
    ('baby blue',     'BB',  'spray',    array[80, 70, 60, 55, 50]),
    ('baby blue',     'BB',  'standard', array[80, 70, 60, 55, 50, 45, 40]),
    ('silver dollar', 'SD',  'spray',    array[80, 70, 60, 55, 50]),
    ('silver dollar', 'SD',  'standard', array[80, 70, 60, 55, 50]),
    ('parvifolia',    'PAR', 'spray',    array[null]::int[]),
    ('parvifolia',    'PAR', 'standard', array[null]::int[]),
    ('globulus',      'GLO', 'spray',    array[null]::int[]),
    ('globulus',      'GLO', 'standard', array[null]::int[]),
    ('gunni',         'GUN', 'spray',    array[null]::int[]),
    ('gunni',         'GUN', 'standard', array[null]::int[]),
    ('cinerea',       'CIN', 'spray',    array[null]::int[]),
    ('cinerea',       'CIN', 'standard', array[null]::int[])
),
wanted as (
  select c.id as category_id, g.form, l.length_cm,
         c.name || ' ' || g.form || coalesce(' ' || l.length_cm || ' cm', '') as name,
         g.code || case g.form when 'spray' then '-SPR' else '-STD' end
                || coalesce('-' || l.length_cm, '') as sku
    from grades g
    join public.categories c on lower(c.name) = g.variety and c.deleted_at is null
    cross join lateral unnest(g.lengths) as l (length_cm)
)
insert into public.products (sku, name, category_id, stem_form, length_cm, unit)
select w.sku, w.name, w.category_id, w.form, w.length_cm, 'stem'
  from wanted w
 -- A product the owner already typed in by hand is kept, not duplicated.
 where not exists (
   select 1 from public.products p
    where p.deleted_at is null and (upper(p.sku) = w.sku or lower(p.name) = lower(w.name))
 );
