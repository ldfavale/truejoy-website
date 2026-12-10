-- Testimonios administrables: tabla, RLS, subida de fotos y la fila que hoy está en el código.
-- Aplicar A MANO en el SQL Editor de Supabase ANTES de desplegar el código.
-- Requiere 2026-11-product-admin.sql (is_admin, set_updated_at, bucket product-images).
-- Es aditivo, corre en una sola transacción y se puede volver a ejecutar.

begin;

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  quote text not null,
  image_url text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint testimonials_author_length check (char_length(btrim(author)) between 1 and 120),
  constraint testimonials_quote_length check (char_length(btrim(quote)) between 1 and 1500),
  constraint testimonials_image_present check (btrim(image_url) <> '')
);

drop trigger if exists testimonials_set_updated_at on public.testimonials;
create trigger testimonials_set_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at();

-- Sin política de DELETE: un testimonio se oculta, no se borra
alter table public.testimonials enable row level security;

drop policy if exists "testimonials_select" on public.testimonials;
create policy "testimonials_select" on public.testimonials
  for select using (is_active or public.is_admin());

drop policy if exists "testimonials_admin_insert" on public.testimonials;
create policy "testimonials_admin_insert" on public.testimonials
  for insert to authenticated with check (public.is_admin());

drop policy if exists "testimonials_admin_update" on public.testimonials;
create policy "testimonials_admin_update" on public.testimonials
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.testimonials to anon, authenticated;
grant insert, update on public.testimonials to authenticated;

-- Las fotos van al bucket existente, en testimonials/. Lectura y borrado de admin ya están cubiertos
drop policy if exists "testimonial_images_admin_insert" on storage.objects;
create policy "testimonial_images_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and name like 'testimonials/%' and public.is_admin());

insert into public.testimonials (id, author, quote, image_url)
values (
  '6c1f0b7e-2d4a-4f19-9b3e-8a5c2e7d1f40',
  'Gerardo y Yasmir',
  'Gerardo: Juegos del saber cristiano para aprender más de la Palabra del Señor. Entretiene y enseña para crecer en el conocimiento del Señor. Muy contento y feliz por este proyecto pensado para educar, entretener y saber más de la Palabra del Señor.

Yasmir: Es una bendición este proyecto en el Señor. Participé en el juego PALIPALI y me gustó mucho, fue muy divertido y con pensamiento bíblico. Muy bendecida y feliz por ustedes. Éxitos en su emprendimiento. Que el Señor los use y bendiga.',
  '/images/gerardo-yasmir.jpg'
)
on conflict (id) do nothing;

notify pgrst, 'reload schema';

commit;
