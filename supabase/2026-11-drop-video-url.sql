-- ============================================================================
-- ADVERTENCIA: NO EJECUTAR TODAVÍA.
-- Aplicar SOLO cuando el deploy del panel admin ya esté en PRODUCCIÓN y
-- verificado. El código anterior todavía lee video_url: si borrás la columna
-- antes (o hacés rollback a ese deploy después), la tienda anterior pierde los
-- tutoriales y el seed viejo falla.
-- Esto es irreversible.
-- ============================================================================

begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'tutorial_url'
  ) then
    raise exception 'Falta tutorial_url: primero aplicá 2026-11-product-admin.sql';
  end if;
end $$;

alter table public.products drop column if exists video_url;

notify pgrst, 'reload schema';

commit;
