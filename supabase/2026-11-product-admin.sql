-- Panel admin de productos: esquema, backfill, RLS, Storage y guardado transaccional.
-- Aplicar A MANO en el SQL Editor de Supabase ANTES de desplegar el código.
-- Es aditivo (el código anterior sigue funcionando) y corre en una sola transacción:
-- si algo falla, no se aplica nada. Se puede volver a ejecutar.
-- Pasos completos: docs/product-admin.md

begin;

-- 1. Rol admin: se lee de app_metadata, que el usuario no puede editar
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

-- 2. Columnas nuevas
alter table public.products
  add column if not exists slug text,
  add column if not exists is_active boolean not null default true,
  add column if not exists players_min integer,
  add column if not exists players_max integer,
  add column if not exists duration_minutes integer,
  add column if not exists compare_at_price numeric(10, 2),
  add column if not exists sku text,
  add column if not exists contents text,
  add column if not exists featured boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

-- 3. tutorial_url (expand). Solo se copia cuando se crea la columna, para que
-- volver a ejecutar el archivo no reponga links que un admin haya borrado.
-- Los placeholders dQw4w9WgXcQ no se copian: el código ya no los filtra.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'tutorial_url'
  ) then
    alter table public.products add column tutorial_url text;
    update public.products
      set tutorial_url = video_url
      where video_url is not null
        and btrim(video_url) <> ''
        and video_url not like '%dQw4w9WgXcQ%';
  end if;
end $$;

-- 4. Backfill de slugs (misma regla que slugify() en lib/product-rules.ts)
update public.products
set slug = btrim(
  regexp_replace(
    translate(
      -- NFC: un acento guardado como carácter aparte se compone antes de traducir
      lower(normalize(name, NFC)),
      'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ',
      'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc'
    ),
    '[^a-z0-9]+', '-', 'g'
  ),
  '-'
)
where slug is null;

-- Un slug duplicado nunca se resuelve con un sufijo automático: se corta y se informa
do $$
declare
  problems text;
begin
  select string_agg(format('"%s" (%s productos)', slug, total), ', ')
  into problems
  from (
    select slug, count(*) as total
    from public.products
    group by slug
    having count(*) > 1 or slug = ''
  ) as repeated;

  if problems is not null then
    raise exception 'No se puede generar el backfill: slugs vacíos o duplicados: %. Corregí los nombres duplicados y volvé a ejecutar.', problems;
  end if;
end $$;

alter table public.products alter column slug set not null;
create unique index if not exists products_slug_key on public.products (slug);

-- 5. Restricciones. "not valid": se exigen en escrituras nuevas sin revisar filas viejas
alter table public.products
  drop constraint if exists products_slug_format,
  drop constraint if exists products_name_length,
  drop constraint if exists products_price_positive,
  drop constraint if exists products_compare_at_price,
  drop constraint if exists products_stock_range,
  drop constraint if exists products_players_range,
  drop constraint if exists products_duration_positive;

alter table public.products
  add constraint products_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$') not valid,
  add constraint products_name_length check (char_length(btrim(name)) between 1 and 120) not valid,
  add constraint products_price_positive check (price > 0) not valid,
  add constraint products_compare_at_price check (compare_at_price is null or compare_at_price > price) not valid,
  add constraint products_stock_range check (stock >= 0) not valid,
  add constraint products_players_range check (
    (players_min is null or players_min >= 1)
    and (players_max is null or players_max >= 1)
    and (players_min is null or players_max is null or players_min <= players_max)
  ) not valid,
  add constraint products_duration_positive check (duration_minutes is null or duration_minutes > 0) not valid;

-- 6. Galería
create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  type text not null default 'image',
  url text not null,
  alt text,
  position integer not null,
  constraint product_media_type check (type in ('image')),
  constraint product_media_position check (position between 0 and 7),
  constraint product_media_product_position unique (product_id, position)
);

-- Backfill: la imagen actual pasa a ser la foto principal (no se mueve de /images/products)
insert into public.product_media (product_id, type, url, position)
select p.id, 'image', p.image_url, 0
from public.products p
where p.image_url is not null
  and btrim(p.image_url) <> ''
  and not exists (select 1 from public.product_media m where m.product_id = p.id);

-- 7. updated_at automático (se crea después del backfill)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 8. RLS de productos. No hay política de DELETE: no existe el borrado definitivo
alter table public.products enable row level security;

drop policy if exists "Cualquiera puede ver los productos" on public.products;
drop policy if exists "products_select" on public.products;
create policy "products_select" on public.products
  for select using (is_active or public.is_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert" on public.products
  for insert to authenticated with check (public.is_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.product_media enable row level security;

drop policy if exists "product_media_select" on public.product_media;
create policy "product_media_select" on public.product_media
  for select using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );

drop policy if exists "product_media_admin_write" on public.product_media;
create policy "product_media_admin_write" on public.product_media
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.product_media to anon, authenticated;
grant insert, update, delete on public.product_media to authenticated;

-- 9. Storage. El bucket es público para leer por URL; límites también del lado del servidor
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- SELECT hace falta para que un admin pueda borrar archivos desde la API
drop policy if exists "product_images_admin_select" on storage.objects;
create policy "product_images_admin_select" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and name like 'products/%' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and name like 'products/%' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- 10. Guardado transaccional: producto + fotos, con concurrencia optimista.
-- security invoker: RLS sigue aplicando al usuario que llama.
-- p_expected_updated_at null = alta.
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

  if media_count > 8 then
    raise exception 'photo_limit';
  end if;
  if data.is_active and media_count = 0 then
    raise exception 'photo_required';
  end if;

  if p_expected_updated_at is null then
    insert into public.products (
      id, name, slug, description, price, compare_at_price, stock, category, age_range,
      players_min, players_max, duration_minutes, sku, contents, tutorial_url, is_active, featured, image_url
    ) values (
      data.id, data.name, data.slug, data.description, data.price, data.compare_at_price, data.stock,
      data.category, data.age_range, data.players_min, data.players_max, data.duration_minutes, data.sku,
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

    update public.products set
      name = data.name,
      slug = data.slug,
      description = data.description,
      price = data.price,
      compare_at_price = data.compare_at_price,
      stock = data.stock,
      category = data.category,
      age_range = data.age_range,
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

revoke execute on function public.save_product(jsonb, jsonb, timestamptz) from public, anon;
grant execute on function public.save_product(jsonb, jsonb, timestamptz) to authenticated;

-- Que la API vea las columnas y la función nuevas sin esperar
notify pgrst, 'reload schema';

commit;
