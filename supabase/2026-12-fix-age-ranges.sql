-- Corrige los rangos de edad de ¿Recuerdas? Rey David, Quién soy y Pali-Pali.
-- Los juegos de "6 en adelante" quedan en 6 - 10; Pali-Pali queda en 10+.
-- Luz, Biblia, Acción conserva todos los rangos (6 a 18+) y no se toca.
-- Escribe solo age_ranges y deja age_range como copia del primer valor, igual que save_product.
-- Si no encuentra los 5 productos, no cambia nada.

begin;

do $$
declare
  changed integer;
begin
  update public.products p set
    age_ranges = v.age_ranges,
    age_range = (v.age_ranges)[1]
  from (values
    ('quien-soy-edicion-personas-de-la-biblia', array['6 - 8', '8 - 10']),
    ('quien-soy-edicion-personas-de-la-biblia-lata', array['6 - 8', '8 - 10']),
    ('recuerdas-el-rey-david', array['6 - 8', '8 - 10']),
    ('recuerdas-el-rey-david-lata', array['6 - 8', '8 - 10']),
    ('pali-pali', array['10+'])
  ) as v (slug, age_ranges)
  where p.slug = v.slug;

  get diagnostics changed = row_count;
  if changed <> 5 then
    raise exception 'Se esperaban 5 productos y se encontraron %', changed;
  end if;
end $$;

commit;
