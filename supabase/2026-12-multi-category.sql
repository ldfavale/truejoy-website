-- Varias categorías y rangos de edad por producto.
-- Aplicar A MANO en el SQL Editor de Supabase ANTES de desplegar el código.
-- Requiere 2026-11-product-admin.sql. Es aditivo (el código anterior sigue funcionando),
-- corre en una sola transacción y se puede volver a ejecutar.
-- category y age_range quedan como copia del primer valor hasta una limpieza posterior.

begin;

alter table public.products
  add column if not exists categories text[] not null default '{}',
  add column if not exists age_ranges text[] not null default '{}';

-- Copia los valores actuales solo donde la lista está vacía
update public.products
set categories = array[btrim(category)]
where categories = '{}' and btrim(category) <> '';

update public.products
set age_ranges = array[btrim(age_range)]
where age_ranges = '{}' and btrim(age_range) <> '';

create or replace function public.save_product(
  p_product jsonb,
  p_media jsonb,
  p_expected_updated_at timestamptz default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  data public.products;
  current_row public.products;
  saved public.products;
  previous_urls text[];
  removed_urls text[];
  media_count integer := jsonb_array_length(p_media);
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  data := jsonb_populate_record(null::public.products, p_product);
  -- Un cliente anterior solo manda category/age_range: se convierten a lista
  if not (p_product ? 'categories') then
    data.categories := array_remove(array[data.category], null);
  end if;
  if not (p_product ? 'age_ranges') then
    data.age_ranges := array_remove(array[data.age_range], null);
  end if;
  data.categories := coalesce(data.categories, '{}');
  data.age_ranges := coalesce(data.age_ranges, '{}');

  if media_count > 8 then
    raise exception 'photo_limit';
  end if;
  if data.is_active and media_count = 0 then
    raise exception 'photo_required';
  end if;

  if p_expected_updated_at is null then
    insert into public.products (
      id, name, slug, description, price, compare_at_price, stock, category, age_range, categories, age_ranges,
      players_min, players_max, duration_minutes, sku, contents, tutorial_url, is_active, featured, image_url
    ) values (
      data.id, data.name, data.slug, data.description, data.price, data.compare_at_price, data.stock,
      (data.categories)[1], (data.age_ranges)[1], data.categories, data.age_ranges, data.players_min, data.players_max, data.duration_minutes, data.sku,
      data.contents, data.tutorial_url, data.is_active, data.featured, p_media -> 0 ->> 'url'
    )
    returning * into saved;
  else
    -- for update: dos guardados simultáneos se serializan y el segundo ve el updated_at nuevo
    select * into current_row from public.products where id = data.id for update;
    if not found then
      raise exception 'product_not_found';
    end if;
    if current_row.updated_at is distinct from p_expected_updated_at then
      raise exception 'stale_product';
    end if;

    -- Un cliente anterior que no cambió el valor no debe borrar los demás
    if not (p_product ? 'categories') and data.category is not distinct from current_row.category then
      data.categories := current_row.categories;
    end if;
    if not (p_product ? 'age_ranges') and data.age_range is not distinct from current_row.age_range then
      data.age_ranges := current_row.age_ranges;
    end if;

    update public.products set
      name = data.name,
      slug = data.slug,
      description = data.description,
      price = data.price,
      compare_at_price = data.compare_at_price,
      stock = data.stock,
      category = (data.categories)[1],
      age_range = (data.age_ranges)[1],
      categories = data.categories,
      age_ranges = data.age_ranges,
      players_min = data.players_min,
      players_max = data.players_max,
      duration_minutes = data.duration_minutes,
      sku = data.sku,
      contents = data.contents,
      tutorial_url = data.tutorial_url,
      is_active = data.is_active,
      featured = data.featured,
      image_url = p_media -> 0 ->> 'url'
    where id = data.id
    returning * into saved;
  end if;

  select coalesce(array_agg(url), '{}') into previous_urls
  from public.product_media where product_id = saved.id;

  delete from public.product_media where product_id = saved.id;

  insert into public.product_media (product_id, type, url, alt, position)
  select saved.id, 'image', item ->> 'url', item ->> 'alt', (ordinality - 1)::integer
  from jsonb_array_elements(p_media) with ordinality as entries (item, ordinality);

  select coalesce(array_agg(old_url), '{}') into removed_urls
  from unnest(previous_urls) as old_url
  where not exists (
    select 1 from public.product_media m where m.product_id = saved.id and m.url = old_url
  );

  return jsonb_build_object(
    'id', saved.id,
    'slug', saved.slug,
    'previous_slug', current_row.slug,
    'updated_at', saved.updated_at,
    'removed_urls', to_jsonb(removed_urls)
  );
end $$;

notify pgrst, 'reload schema';

commit;
