-- Testimonios enviados desde la web por visitantes sin cuenta.
-- Requiere 2026-12-testimonials.sql. Aditivo, en una sola transacción y se puede volver a ejecutar.
--
-- Modelo de seguridad:
-- - anon NO puede insertar en ninguna tabla. Todo pasa por dos RPC SECURITY DEFINER que exigen
--   un secreto que solo conoce el servidor (TESTIMONIAL_SUBMIT_SECRET en Vercel). El servidor
--   verifica Turnstile antes de llamarlas.
-- - La foto va a un bucket PRIVADO y solo se puede subir con un ticket de un solo uso emitido por el servidor.
-- - El email vive en una tabla aparte que solo leen los admins.
-- - No se puede publicar sin consentimiento, y el consentimiento de la web no se puede cambiar.
--
-- Después de aplicarlo, guardar el hash SHA-256 (hex) del secreto, nunca el secreto:
--   insert into private.settings (key, value) values ('testimonial_submit_secret_sha256', '<hash hex>')
--   on conflict (key) do update set value = excluded.value;

begin;

-- 1. Esquema privado: PostgREST no lo expone
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.settings (
  key text primary key,
  value text not null
);

create table if not exists private.testimonial_upload_tickets (
  path text primary key,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 minutes',
  used_at timestamptz
);

create table if not exists private.testimonial_rate_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('upload', 'submit')),
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists testimonial_rate_events_lookup on private.testimonial_rate_events (kind, ip_hash, created_at);
create index if not exists testimonial_rate_events_created on private.testimonial_rate_events (created_at);

revoke all on all tables in schema private from public, anon, authenticated;

-- 2. Testimonios: foto opcional, consentimiento y origen
alter table public.testimonials alter column image_url drop not null;
alter table public.testimonials drop constraint if exists testimonials_image_present;
alter table public.testimonials add constraint testimonials_image_present
  check (image_url is null or btrim(image_url) <> '');

-- Los existentes los cargó un admin: se asume autorización
alter table public.testimonials add column if not exists publication_consent boolean not null default true;
alter table public.testimonials add column if not exists source text not null default 'admin';
alter table public.testimonials drop constraint if exists testimonials_source_valid;
alter table public.testimonials add constraint testimonials_source_valid check (source in ('admin', 'web'));
alter table public.testimonials drop constraint if exists testimonials_publish_requires_consent;
alter table public.testimonials add constraint testimonials_publish_requires_consent
  check (not is_active or publication_consent);

create index if not exists testimonials_created_at on public.testimonials (created_at desc);

-- El origen nunca cambia y el consentimiento de un envío web es del visitante, no del admin
create or replace function private.testimonials_guard_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.source is distinct from old.source then
    raise exception 'testimonial source is immutable' using errcode = '42501';
  end if;
  if old.source = 'web' and new.publication_consent is distinct from old.publication_consent then
    raise exception 'web testimonial consent is immutable' using errcode = '42501';
  end if;
  return new;
end
$$;

drop trigger if exists testimonials_guard_update on public.testimonials;
create trigger testimonials_guard_update
  before update on public.testimonials
  for each row execute function private.testimonials_guard_update();

-- Borrado: solo admins (ya no se ocultan, se pueden borrar)
drop policy if exists "testimonials_admin_delete" on public.testimonials;
create policy "testimonials_admin_delete" on public.testimonials
  for delete to authenticated using (public.is_admin());
grant delete on public.testimonials to authenticated;

-- 3. Datos privados del envío: solo admins
create table if not exists public.testimonial_contacts (
  testimonial_id uuid primary key references public.testimonials (id) on delete cascade,
  email text,
  pending_photo_path text,
  created_at timestamptz not null default now(),
  constraint testimonial_contacts_email_length check (email is null or char_length(email) between 3 and 254)
);

alter table public.testimonial_contacts enable row level security;

drop policy if exists "testimonial_contacts_admin_select" on public.testimonial_contacts;
create policy "testimonial_contacts_admin_select" on public.testimonial_contacts
  for select to authenticated using (public.is_admin());

drop policy if exists "testimonial_contacts_admin_update" on public.testimonial_contacts;
create policy "testimonial_contacts_admin_update" on public.testimonial_contacts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.testimonial_contacts from public, anon, authenticated;
grant select, update (pending_photo_path) on public.testimonial_contacts to authenticated;

-- 4. Bucket privado para fotos pendientes; los límites también los aplica Storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('testimonial-submissions', 'testimonial-submissions', false, 3145728, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- La política de Storage corre como anon: la consulta al ticket va en una función acotada
create or replace function private.testimonial_upload_allowed(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.testimonial_upload_tickets t
    where t.path = p_name and t.used_at is null and t.expires_at > now()
  )
$$;

revoke all on function private.testimonial_upload_allowed(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.testimonial_upload_allowed(text) to anon, authenticated;

drop policy if exists "testimonial_submissions_ticket_insert" on storage.objects;
create policy "testimonial_submissions_ticket_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'testimonial-submissions' and private.testimonial_upload_allowed(name));

drop policy if exists "testimonial_submissions_admin_select" on storage.objects;
create policy "testimonial_submissions_admin_select" on storage.objects
  for select to authenticated using (bucket_id = 'testimonial-submissions' and public.is_admin());

drop policy if exists "testimonial_submissions_admin_delete" on storage.objects;
create policy "testimonial_submissions_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'testimonial-submissions' and public.is_admin());

-- 5. Funciones internas de las RPC
create or replace function private.assert_testimonial_secret(p_secret text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_secret is null or not exists (
    select 1 from private.settings s
    where s.key = 'testimonial_submit_secret_sha256'
      and s.value = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  ) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
end
$$;

-- PT429: PostgREST responde HTTP 429 y supabase-js recibe ese código
create or replace function private.check_testimonial_rate(p_ip_hash text, p_kind text, p_per_ip_hour int, p_global_day int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid ip hash' using errcode = '22023';
  end if;

  delete from private.testimonial_rate_events where created_at < now() - interval '2 days';
  delete from private.testimonial_upload_tickets where created_at < now() - interval '2 days';

  if (select count(*) from private.testimonial_rate_events e
      where e.kind = p_kind and e.ip_hash = p_ip_hash and e.created_at > now() - interval '1 hour') >= p_per_ip_hour
    or (select count(*) from private.testimonial_rate_events e
      where e.kind = p_kind and e.created_at > now() - interval '1 day') >= p_global_day then
    raise exception 'rate limited' using errcode = 'PT429';
  end if;

  insert into private.testimonial_rate_events (kind, ip_hash) values (p_kind, p_ip_hash);
end
$$;

revoke all on function private.assert_testimonial_secret(text) from public, anon, authenticated;
revoke all on function private.check_testimonial_rate(text, text, int, int) from public, anon, authenticated;
revoke all on function private.testimonials_guard_update() from public, anon, authenticated;

-- 6. RPC públicas (protegidas por el secreto del servidor)
create or replace function public.issue_testimonial_upload_ticket(p_secret text, p_ip_hash text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text := 'pending/' || gen_random_uuid()::text || '.jpg';
begin
  perform private.assert_testimonial_secret(p_secret);
  perform private.check_testimonial_rate(p_ip_hash, 'upload', 10, 200);
  insert into private.testimonial_upload_tickets (path, ip_hash) values (v_path, p_ip_hash);
  return v_path;
end
$$;

create or replace function public.submit_testimonial(
  p_secret text,
  p_ip_hash text,
  p_author text,
  p_quote text,
  p_email text,
  p_consent boolean,
  p_photo_path text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := nullif(btrim(coalesce(p_email, '')), '');
begin
  perform private.assert_testimonial_secret(p_secret);
  perform private.check_testimonial_rate(p_ip_hash, 'submit', 5, 100);

  if p_consent is null then
    raise exception 'consent required' using errcode = '22023';
  end if;
  if v_email is not null and (char_length(v_email) > 254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  if p_photo_path is not null then
    -- El ticket es de esta IP, no se usó y la foto ya está en el bucket
    update private.testimonial_upload_tickets t
      set used_at = now()
      where t.path = p_photo_path
        and t.ip_hash = p_ip_hash
        and t.used_at is null
        and t.created_at > now() - interval '1 hour';
    if not found then
      raise exception 'invalid upload ticket' using errcode = '22023';
    end if;
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'testimonial-submissions' and o.name = p_photo_path
    ) then
      raise exception 'photo not uploaded' using errcode = '22023';
    end if;
  end if;

  -- Los límites de largo los aplican las restricciones de la tabla
  insert into public.testimonials (id, author, quote, image_url, is_active, publication_consent, source)
  values (v_id, btrim(p_author), btrim(p_quote), null, false, p_consent, 'web');

  insert into public.testimonial_contacts (testimonial_id, email, pending_photo_path)
  values (v_id, v_email, p_photo_path);

  return v_id;
end
$$;

revoke all on function public.issue_testimonial_upload_ticket(text, text) from public;
revoke all on function public.submit_testimonial(text, text, text, text, text, boolean, text) from public;
grant execute on function public.issue_testimonial_upload_ticket(text, text) to anon, authenticated;
grant execute on function public.submit_testimonial(text, text, text, text, text, boolean, text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
