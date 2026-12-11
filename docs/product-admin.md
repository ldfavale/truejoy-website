# Product admin: rollout and operation

All SQL is applied **by hand** in the Supabase SQL Editor. There is a single database and it is production.

## Rollout order

The order matters. The new code needs the new columns, including on **preview deployments**, which use the same database: until step 2 is done, a preview shows an empty catalog.

1. **Check before applying** (read-only). Back up the `products` table (Table Editor, export as CSV), then run:

   ```sql
   -- Must return no rows. Duplicate names would produce duplicate slugs and abort the script.
   select name, count(*) from public.products group by name having count(*) > 1;

   -- Existing write policies. See "Check for extra policies" below.
   select schemaname, tablename, policyname, cmd, roles, qual, with_check
   from pg_policies
   where (schemaname = 'public' and tablename = 'products')
      or (schemaname = 'storage' and tablename = 'objects');
   ```

2. **Apply** `supabase/2026-11-product-admin.sql`. It runs in one transaction: if it fails, nothing changes. The old code keeps working afterwards.
3. **Give yourself the admin role** (next section).
4. **Deploy** the code.
5. **Verify in production**: the catalog lists the products, an old `/productos/<uuid>` link redirects, and you can edit a product and upload a photo.
6. **Only then** apply `supabase/2026-11-drop-video-url.sql`. It is irreversible, and rolling back to the previous deploy after it loses the tutorials there.

### Check for extra policies

Postgres combines permissive policies with OR. Any other policy that allows `insert`, `update`, `delete` or `all` on `products`, or writes to `product-images` in `storage.objects` (including a policy that does not filter by `bucket_id`), would let non-admins write. After step 2, re-run the second query: the only write policies on `products` must be `products_admin_insert` and `products_admin_update`. Remove any other one you did not intend to keep. The same applies to reads: an extra `select` or `all` policy on `products` would expose archived products to anyone calling the API directly, so the only read policy must be `products_select`.

## Make a user an admin

The role lives in `app_metadata`, which users cannot edit themselves. `user_metadata` grants nothing.

1. The person registers on the site and confirms their email.
2. In the Supabase dashboard, open **SQL Editor** and run, replacing the email:

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
   where email = 'admin@example.com';
   ```

   Check that it reports **1 row** updated.
3. The person **signs out and signs in again**. The role travels inside the session token, so an existing session does not have it yet.

To remove the role:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data - 'role'
where email = 'admin@example.com';
```

A token that was already issued keeps the role until it expires (one hour by default). To cut access immediately, also revoke that user's sessions.

## Using the panel

- Open **Panel admin** from the user menu, or go to `/admin/productos`.
- **Descripción** and **Contenido de la caja** accept Markdown: use the toolbar (bold, italic, bulleted and numbered lists) and check **Vista previa**. HTML is shown as plain text. The catalog cards and search engines get the description without formatting. **Contenido de la caja** is not shown in the store yet.
- Prices are whole pesos: decimals and commas are rejected. A product saved earlier with cents has to be corrected before it can be saved from the form.
- In **Duración**, the arrows move in steps of 5 minutes; any whole number from 1 can be typed. The mouse wheel does not change numeric fields.
- From the list you can publish or archive (**Publicado**), feature (**Destacado**) and edit the stock without opening the product. Changes save immediately; if one fails, the control goes back to its previous value. Stock saves on Enter or when you leave the field; Escape discards it. Price is edited only in the full form.
- A product without photos cannot be published.
- The status filter (**Todos / Publicados / Archivados / Destacados**) is part of the URL and combines with the search. **Destacados** includes archived products that are marked as featured.
- The home page shows up to 4 published featured products. You can mark more than 4: the 4 newest are shown.
- **Ver en tienda** opens the public page in a new tab; for an archived product it shows "not found".
- Products are never deleted. Turn **Publicado** off to archive one: it leaves the store and its page returns 404.
- Changing a slug breaks links that use the previous slug. Only old `/productos/<uuid>` links are redirected.
- The first photo is the main one (catalog, cart and social preview). Publishing needs at least one.
- Photos uploaded and then not saved stay in Storage. This is expected for now; their paths are `products/<product_id>/<uuid>.<ext>`, so a later cleanup can compare the bucket with `product_media`.
- If a Storage file cannot be deleted after a save, the product is still saved and the file is left behind as one more orphan; the server logs the path.

## Testimonials

**Rollout:** apply `supabase/2026-12-testimonials.sql` in the SQL Editor **before** deploying the code. Preview deployments use the same database. Until it is applied, the home page hides the testimonials section and the panel reports a load error. The script also inserts the testimonial that used to be hardcoded.

**Check after applying** (read-only): the only write policies on `testimonials` must be `testimonials_admin_insert` and `testimonials_admin_update`, and the new Storage policy only allows admins to upload under `testimonials/`.

```sql
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where (schemaname = 'public' and tablename = 'testimonials')
   or (schemaname = 'storage' and tablename = 'objects');
```

**Using it:** open **Testimonios** in the panel. Each testimonial has a name, a text and one photo. For several signed quotes, separate them with a blank line. **Publicado** controls whether it shows on the home page; there is no delete. The home page lists them oldest first. The selected photo is larger and in the middle once there are three or more (with two there is no middle). The row shows up to five photos, three on phones; the rest are reached by tapping the neighbours.

## Varias categorías y rangos de edad

1. Aplicar `supabase/2026-12-multi-category.sql` en el SQL Editor **antes** de desplegar el código (el preview de Vercel usa la misma base, así que también lo necesita).
2. Desplegar. `category` y `age_range` siguen existiendo como copia del primer valor.
3. Justo después, aplicar `supabase/2026-12-multi-category-data.sql` (carga las categorías y edades de los 13 productos). Aplicarlo una sola vez: repetirlo pisa lo editado en el panel.
