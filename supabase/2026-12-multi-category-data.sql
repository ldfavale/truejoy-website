-- Categorías y rangos de edad de los productos publicados.
-- Aplicar A MANO en el SQL Editor de Supabase DESPUÉS de desplegar el código.
-- Requiere 2026-12-multi-category.sql. Si no encuentra los 13 productos, no cambia nada.

begin;

do $$
declare
  changed integer;
begin
  update public.products p set
    categories = v.categories,
    age_ranges = v.age_ranges,
    category = v.categories[1],
    age_range = v.age_ranges[1]
  from (values
    ('quien-soy-edicion-personas-de-la-biblia', array['Juegos Familiares', 'Preguntas y adivinanzas'], array['6 - 8', '8 - 10', '10+', '16+', '18+']),
    ('quien-soy-edicion-personas-de-la-biblia-lata', array['Juegos Familiares', 'Preguntas y adivinanzas'], array['6 - 8', '8 - 10', '10+', '16+', '18+']),
    ('recuerdas-el-rey-david', array['Juegos Infantiles', 'Juegos Familiares', 'Memoria'], array['6 - 8', '8 - 10', '10+', '16+', '18+']),
    ('recuerdas-el-rey-david-lata', array['Juegos Infantiles', 'Juegos Familiares', 'Memoria'], array['6 - 8', '8 - 10', '10+', '16+', '18+']),
    ('recuerdas-didactico-la-reina-ester', array['Juegos Infantiles', 'Memoria', 'Didácticos'], array['4 - 6']),
    ('recuerdas-didactico-la-reina-ester-lata', array['Juegos Infantiles', 'Memoria', 'Didácticos'], array['4 - 6']),
    ('recuerdas-didactico-el-rey-david', array['Juegos Infantiles', 'Memoria', 'Didácticos'], array['4 - 6']),
    ('recuerdas-silabas-el-arca-de-noe-5-a-7-anos', array['Juegos Infantiles', 'Memoria', 'Didácticos'], array['4 - 6']),
    ('luz-biblia-accion', array['Juegos Familiares', 'En equipo'], array['6 - 8', '8 - 10', '10+', '16+', '18+']),
    ('luz-biblia-accion-lata', array['Juegos Familiares', 'En equipo'], array['6 - 8', '8 - 10', '10+', '16+', '18+']),
    ('pali-pali', array['Juegos Familiares', 'Preguntas y adivinanzas', 'Memoria'], array['8 - 10', '10+', '16+', '18+']),
    ('charlas-de-mesa-mujeres', array['Dinámicas', 'Mujeres'], array['10+', '16+', '18+']),
    ('viejos-conocidos-matrimonios', array['Dinámicas', 'Parejas y matrimonios'], array['18+'])
  ) as v (slug, categories, age_ranges)
  where p.slug = v.slug;

  get diagnostics changed = row_count;
  if changed <> 13 then
    raise exception 'Se esperaban 13 productos y se encontraron %', changed;
  end if;
end $$;

commit;
