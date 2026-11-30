# Feature: product admin (create/edit) + e-commerce photo carousel with zoom
Branch: `feat/product-admin` (base 0076358). Delivery: ask-on-risk (PR chain question deferred; no PR requested yet).
Test runner: `node --test` (Node `--experimental-strip-types`, no new dependency). Test-first for pure rules.

## Specs
Goal (verbatim): Let an admin create, edit and archive products with multiple photos and the missing catalog fields, and give shoppers an e-commerce style photo carousel with a zoom loupe on the product page.

Decisions (binding, verbatim)
- S1 (D1): Admin = Supabase `app_metadata.role = 'admin'` (not user-editable). Checked by RLS (`auth.jwt() -> 'app_metadata' ->> 'role'`) and by `proxy.ts` protecting `/admin`. The user sets the claim by hand in the Supabase dashboard; ship written instructions.
- S2 (D2): Photos stored in Supabase Storage, public bucket `product-images`, write/delete policies admin-only. Upload goes browser → Storage directly (not through a Vercel function, 4.5 MB body limit).
- S3 (D3): New table `product_media (id, product_id, type, url, alt, position)`; `type` constrained to `'image'` only for now (future `'video'` without a table rename). `products.image_url` stays as the main photo (position 0) for catalog/cart compatibility.
- S4 (D4): Create, edit and archive (`is_active boolean`). No hard delete. Archived products are hidden from the public catalog and the public product page returns 404.
- S5 (D5): New product fields: `slug`, `is_active`, `players_min`, `players_max`, `duration_minutes`, `compare_at_price`, `sku`, `contents`, `featured`, `updated_at`. Weight/dimensions deferred.
- S6 (D6): Zoom UX: hover-zoom inside the main image on desktop; click/tap opens a fullscreen lightbox with pinch/zoom on desktop and mobile. Carousel: thumbnails below on desktop, swipe + dots on mobile.
- S7 (D7): Admin UI strings hardcoded in es-AR voseo, centralized in a single admin messages file for a mechanical `next-intl` migration later.
- S8 (D8): `featured`: home shows featured products first, then fills up to 10 with newest. Catalog default "relevance" order puts featured first.
- S9 (D9): Product URLs become `/productos/[slug]`; `/productos/<uuid>` 301-redirects to the slug. Slug auto-generated from name (no accents, ñ→n, no punctuation), unique, editable by admin. Duplicate slug is an error, never auto-suffixed.
- S10 (D10): Photos: max 8 per product, JPG/PNG/WebP, max 5 MB each, at least 1 required to publish, first photo is the main one, reorder by drag.
- S11 (D11): Backfill SQL for the 11 existing products: generate slugs, `is_active = true`, one `product_media` row per existing `image_url` pointing at the current `/images/products/...` path (not moved to Storage). New fields stay null.
- S12 (D12): Validation with zod on client and server: name required (max 120); price > 0; `compare_at_price` empty or > price; stock integer ≥ 0; `players_min` ≥ 1 and ≤ `players_max`; duration integer > 0. Category chosen from the list of existing categories plus "new category", trimmed.
- S13 (D13): Optimistic concurrency on `updated_at`; Save button disabled while submitting.
- S14 (D14): No orphan-image cleanup in the MVP. Storage path convention fixed now: `products/<product_id>/<uuid>.<ext>`; for a new product the form generates the product UUID client-side before upload. Only delete a Storage file when an admin removes a photo from an already saved product.
- S15 (D15): After save, revalidate home, `/productos` and the product page.
- S16 (D16): Admin routes `/admin/productos` (list with search, active/archived status, "Nuevo producto" button) and `/admin/productos/[id]`. "Panel admin" link in the user menu only for admins. Non-admin hitting `/admin` → home; anonymous → `/login`.
- S17 (D17): Rename `video_url` → `tutorial_url` via expand/contract: this feature's SQL adds `tutorial_url` and copies values; code reads/writes only `tutorial_url`; a second, separate SQL file drops `video_url`, to be applied only after this deploy is in production (file carries that warning).
- S18 (D18): Tutorial link accepts `youtu.be/ID`, `youtube.com/watch?v=ID` and Shorts; stored normalized as `youtube.com/embed/ID`. Only YouTube. Remove the hardcoded `dQw4w9WgXcQ` filter.
- S19 (D19): Lightbox built on Radix Dialog (focus trap, Esc closes), ←/→ navigate, `aria-label` "Foto anterior" / "Foto siguiente", alt fallback "<product name> - foto N de M", branded placeholder when an image fails to load.
- S20 (D20): All SQL (schema, RLS, Storage policies, backfill, drop) written to files and handed to the user to apply by hand in the Supabase SQL Editor; never executed by the agent. Production is the only database.

Behavior examples (each one becomes a test, verbatim)
- S21 (E1): Given an anonymous visitor, when they open `/admin/productos`, then they are redirected to `/login`.
- S22 (E2): Given a logged-in user without `app_metadata.role = 'admin'`, when they open `/admin/productos`, then they are redirected to `/` and an insert/update on `products` or an upload to `product-images` is rejected by RLS.
- S23 (E3): Given an admin, when they create a product named "¿Quién Soy? - Edición Personas de la Biblia", then the suggested slug is `quien-soy-edicion-personas-de-la-biblia`.
- S24 (E4): Given an existing slug, when the admin saves another product with it, then the form shows "Ya existe un producto con ese slug" and nothing is saved.
- S25 (E5): Given an image over 5 MB, when the admin adds it, then the form shows "La imagen supera los 5 MB" and it is not uploaded.
- S26 (E6): Given a GIF, when the admin adds it, then the form shows "Formato no soportado. Usá JPG, PNG o WebP".
- S27 (E7): Given a product with 8 photos, when the admin adds a ninth, then the form shows "Máximo 8 fotos por producto".
- S28 (E8): Given a product open in two tabs, when tab B saves after tab A already saved, then tab B shows "Este producto fue modificado por otra persona. Recargá para ver los cambios." and does not save.
- S29 (E9): Given the admin pastes `https://youtu.be/ABC123` as tutorial link, when saving, then `tutorial_url` is stored as `https://www.youtube.com/embed/ABC123`; given `https://vimeo.com/1`, then the form shows "Pegá un link de YouTube válido".
- S30 (E10): Given an archived product, when a visitor opens its public page, then it returns 404 and it does not appear in `/productos` or `/api/products`.
- S31 (E11): Given a visitor with an old link `/productos/<uuid>`, when they open it, then they get a 301 to `/productos/<slug>`.
- S32 (E12): Given two featured products, when the home renders, then they appear first, followed by the newest products up to 10 total.
- S33 (E13): Given a product with 4 photos on desktop, when the visitor hovers the main image, then it zooms under the cursor; when they click it, the lightbox opens, ←/→ navigate and Esc closes it.
- S34 (E14): Given `compare_at_price` 990 and price 890, when the product renders, then 990 appears struck through next to 890, formatted in the locale's currency.
- S35 (E15): Given the admin removes a photo from a saved product, when saving, then the `product_media` row and the Storage file are both deleted.

- S36 Edge cases (verbatim): Names with accents, ñ, ¿?, ¡! → slug strips them (ñ→n); the name keeps them. `compare_at_price` ≤ price → validation error. `players_min` > `players_max` → validation error. Publishing with zero photos → blocked. Upload then cancel the form → orphan files accepted (D14). Double submit → Save disabled while submitting. Photo fails to load → branded placeholder. Product with a single photo → no arrows/dots/thumbnails; zoom and lightbox still work. Existing 11 products with no Storage photos → keep their `/images/products/...` paths.
- S37 Out of scope (verbatim): Uploading videos to the carousel (table is ready via `product_media.type`). Automatic orphan-image cleanup (future Vercel Schedule). Moving existing `/public` images to Storage. Hard delete of products. Weight and dimensions fields. Non-YouTube tutorial links. `next-intl` migration itself.
- S38 Assumptions (not confirmed by the user; challenge them if the code contradicts): Rollout order: user applies the additive SQL (schema, RLS, Storage, backfill) first, then the deploy goes out, then the drop-`video_url` SQL. Product page `generateMetadata` uses the main photo as `og:image` and the slug as canonical URL. Cart items keyed by product id keep working; no cart migration needed. Catalog cards keep showing a single image (the main photo); the carousel is only on the product page. `npm run seed` / `scripts/seed-db.mjs` get updated to the new fields so the source of truth stays consistent.

## Tasks (all inline: sequential dependencies, no writer reason)
- [x] T1 Pure product rules + tests (slug, YouTube, zod schema, photo rules, route access, zoom math) — S1, S9, S10, S12, S14, S18, S19, S21-S27, S29 — inline (203e538, RED then 30/30)
- [x] T2 SQL files (additive, drop), RLS/Storage/save function, admin instructions — S1-S5, S11, S13, S17, S20, S22, S24, S28, S35 — inline (0cf5330 + f6262f5, PGlite 14/14)
- [x] T3 Public data layer: types, queries, slug pages, 301, /admin gate, home featured, tutorial_url, seed — S4, S8, S9, S16-S18, S21, S22, S30-S32, S34 — inline (88ce687 + f6262f5)
- [x] T4 Gallery carousel, hover zoom, lightbox — S6, S19, S33, S36 — inline (68de5e8 + e750338)
- [x] T5 Admin list, form, upload, save action, menu link — S2, S7, S10, S12-S16, S24-S28, S35 — inline (d337783 + f6262f5)
- [x] T6 Verification: tests, typecheck, lint, build, runtime check, independent verifier (high-risk items 1, 2, 3, 5) (see L4-L6)

## Log
- L1 (2026-11-29) Original request: "Implement feature: Product admin (create/edit) + e-commerce photo carousel with zoom". Its goal, D1-D20, E1-E15, edge cases, out of scope and assumptions are copied verbatim in Specs. It also carried a "Verified context (snapshot at 0076358; starting points, confirm before relying on them)".
- L2 Snapshot verification, contradictions: (a) `components/catalog-section.tsx` renders 4 hardcoded games and uses the 10 queried products only to match ids, so S8/S32 require rendering DB products. (b) No "relevance" sort exists; default is `name-asc`. (c) `permanentRedirect` emits 308, so the 301 of S9/S31 lives in `proxy.ts`. (d) No test runner. (e) Production may hold `dQw4w9WgXcQ` placeholders; the backfill must not copy them since S18 removes the filter.
- L3 Assumptions taken: relevance = featured, then name A-Z (keeps today's order for the rest); home = featured, then newest. `/embed/ID` is also accepted as tutorial input so edits round-trip. Public SELECT policy hides archived rows (defense in depth).
- L4 Runtime check against a local fake Supabase (PGlite running the real SQL, stubbed Auth/Storage; production never contacted): 24/24 browser checks. It found lost focus after closing the lightbox (fixed in e750338). SQL checks: 14/14. Harness lives in the session scratchpad and is not committed (needs dev dependencies, ask first). Not verified against real Supabase.
- L5 Independent verifier: 2 blockers (empty "Nueva categoría…" erased the category; catalog revived an old page). Both reproduced RED, fixed in f6262f5, GREEN 2/2 in a parent-run recheck, then 24/24, 14/14, typecheck, changed-file lint, 30/30 tests and build with placeholder env.
- L6 gentle-ai assess of 0076358..e750338 (untracked excluded): medium, review_due=false (under_budget). No native review run.
- L7 Advisories left open: remove/move/drag stay active during uploads (photo-limit count can go stale); `videoseries` playlist embed accepted as an id; cached 301 can point to an old slug after a slug change; formatPrice hides decimals; carts keep URLs of removed photos; arrow keys on a focused slide leave focus on a hidden slide; NOT VALID constraints apply when a legacy violating row is updated; video_url edits after the first SQL are not recopied; the always-mounted cart drawer exposes role=dialog (pre-existing).
- L8 Choices to confirm: home "Ver todos" tile wraps alone to a third row; new public fields (players, duration, contents, SKU) are not shown on the product page and the struck-through price is not on catalog cards (not requested). CLAUDE.md updated for the new browser-client exception and the test command. Delivery: no push or PR; chain strategy to be asked before a PR (about 2,900 changed lines).
- L9 (2026-11-29) User, verbatim: "Has tu las migraciones y todo lo de SQL y haz el pr". Delivery: single PR to main (size exception). SQL not executed: no database access in the session (no Supabase CLI, psql or connector); credentials were not searched for. The drop file must wait for the production deploy in any case.
