# Feature: storefront navigation, home featured, hero height, admin quick actions, richer product fields
Base: main c4d3f07. Linear stack, stacked-to-main: `feat/storefront-nav-home-hero` (T1) -> `feat/admin-quick-actions` (T2) -> `feat/admin-numeric-markdown` (T3). Delivery: 3 PRs, decided by the user (D1).
Test runner: `npm test` (`node --test`, pure rules only). UI behavior: browser checks against isolated fake data, never writing to production.

## Specs
Goal (verbatim): Make the catalog easier to reach and the home show curated games, and let the admin manage products from the list without opening each one, with product fields that fit their data.

Decisions (made by the user, binding, verbatim)
- S1 (D1): Deliver as 3 separate PRs, in this order: (1) header link + home featured + hero height, (2) admin list quick actions, (3) numeric fields + Markdown editor — simple changes can merge without waiting for the large ones.
- S2 (D2): Header "Catálogo" links to `/productos` on desktop and mobile, and is marked active on `/productos` — the e-commerce catalog is `/productos`; today it scrolls to `/#catalogo`.
- S3 (D3): Home catalog section shows only featured products, at most 4, without filling with non-featured ones; the admin may mark any number as featured (to rotate without unmarking first).
- S4 (D4): From `md` up, the hero is at least the screen height minus the header, using `svh` (not `vh`, which ignores mobile browser bars), capped at 900px; quote and logo vertically centered, "JUEGOS PARA TODOS" at the bottom. On mobile the hero keeps today's content-based height.
- S5 (D5): Admin list gets: a "Publicado" switch (`is_active`), a "Destacado" switch (`featured`), inline stock editing, a "Ver en tienda" link, and a status filter. Inline price editing, duplicate and bulk actions are out — a price typo charges real customers, so price stays in the full form.
- S6 (D6): Quick actions apply immediately (no save button); on failure the control reverts and shows the error.
- S7 (D7): Status filter "Todos / Publicados / Archivados / Destacados" lives in the URL (`?estado=`), combines with the existing `?q=` search, and goes through `queryAdminProducts` — no second query path (CLAUDE.md rule).
- S8 (D8): No pagination in the admin list (11 products; current cap 500).
- S9 (D9): Numeric fields become `type="number"` with arrows: price and compare-at price step 1 min 1; stock step 1 min 0; players min/max step 1 min 1; duration step 5 min 1. Mouse wheel must not change values. Age stays a select.
- S10 (D10): "Descripción" and "Contenido de la caja" use Markdown with a toolbar of Bold, Italic, Bulleted list, Numbered list, plus "Escribir / Vista previa" tabs. Rendered without raw HTML (safe by design against stored XSS). Adds one dependency, `react-markdown`, approved by the user.
- S11 (D11): Wherever description is used as plain text (SEO meta description, first 160 chars; catalog cards), Markdown syntax is stripped.
- S12 (D12): New user-facing strings go in `lib/admin/messages.ts` / `lib/storefront-messages.ts` (next-intl not set up yet), Rioplatense voseo.
- S13 (D13): No SQL changes: `is_active` and `featured` already exist.

Behavior examples (each one becomes a test, verbatim)
- S14 (E1): Given any page, when the user clicks "Catálogo" in the header (desktop or mobile), then they land on `/productos`, and on `/productos` "Catálogo" shows as active.
- S15 (E2): Given 6 active featured products, when the home loads, then the catalog section shows exactly 4, all featured.
- S16 (E3): Given 2 active featured products, when the home loads, then it shows those 2 and no non-featured product.
- S17 (E4): Given 0 active featured products, when the home loads, then the section shows no products and keeps the "Ver catálogo completo" button to `/productos`.
- S18 (E5): Given a viewport ≥ `md`, when the home loads, then the hero fills the screen height minus the header, never taller than 900px; on mobile its height is unchanged from today.
- S19 (E6): Given a product without photos, when the admin views the list, then its "Publicado" switch is disabled with the tooltip "Agregá al menos una foto para publicarlo".
- S20 (E7): Given a product with photos and archived, when the admin turns "Publicado" on, then `is_active` is persisted true and the product appears in `/productos`.
- S21 (E8): Given a save failure on any quick action, then the control reverts to its previous value and shows "No se pudo guardar el cambio. Probá de nuevo."
- S22 (E9): Given the admin edits stock to 7 and presses Enter (or leaves the field), then stock 7 is persisted; pressing Escape restores the previous value without saving.
- S23 (E10): Given the admin types -1 or 2.5 in the stock cell, then the cell is marked invalid and nothing is saved.
- S24 (E11): Given `?q=ju&estado=destacados`, when the list loads, then it shows only featured products whose name or slug matches "ju" (accent-insensitive, as today).
- S25 (E12): Given a product row, when the admin clicks "Ver en tienda", then `/productos/<slug>` opens in a new tab.
- S26 (E13): Given the product form, when the admin scrolls the mouse wheel over the price field, then the value does not change.
- S27 (E14): Given a description "**Divertido** para toda la familia", then the product page renders "Divertido" in bold and the meta description is "Divertido para toda la familia".
- S28 (E15): Given a description containing `<script>alert(1)</script>`, then the product page renders it as text and no script runs.
- S29 (E16): Given an existing plain-text description with line breaks, then it renders as paragraphs, same content as before.

- S30 Edge cases (verbatim): Two admins editing the same field at once → last write wins (single admin today; no locking). Quick actions bypassing validation → they must respect the same rules as the full form (no publishing without photos, stock integer ≥ 0, `save_product` rules). Decimal or comma typed in price → rejected by step 1 / validation (prices are whole pesos — assumption below). Very tall monitors → hero capped at 900px.
- S31 Out of scope (verbatim): Inline price editing, duplicate product, bulk actions. Admin list pagination. Limiting how many products can be featured. next-intl migration. WYSIWYG/HTML editor.
- S32 Assumptions (not confirmed by the user; challenge them if the code contradicts): Prices are whole pesos without cents (step 1). Catalog cards show the description; if they do not, D11 applies only to SEO metadata. The home's client refetch (`components/catalog-section.tsx:51`) must follow the same featured-only rule as the server render.

## Tasks (all inline: linear stack with shared files, no writer reason)
- [x] T1 PR1: header link, home featured, hero height — S2-S4, S12, S14-S18 — inline (RED: storefront-rules module missing; GREEN 41/41, typecheck, lint, build, browser 27/27); commit e512826, assess medium, under_budget
- [x] T2 PR2: admin list quick actions and status filter — S5-S8, S12, S19-S25, S30 — inline (RED: list-rules module missing; GREEN 52/52, typecheck, lint, build, browser 32/32); commit 7b1ee33, assess medium, under_budget
- [x] T3 PR3: numeric fields, Markdown editor and rendering — S9-S12, S26-S29, S30 — inline (RED 4 failing; GREEN 67/67, typecheck, changed-file lint, build, browser 40/40; T1 27/27 and T2 32/32 rerun on this build); commits 0536ad0 + fix commit
- [x] T4 Verification: independent verifier (high-risk items 1, 2, 5, 6), 3 PRs opened — S1, S13 — PR #10, #11, #12 (stacked); fix commit 8ac47cf

## Log
- L1 (2026-11-30) Original request, verbatim heading: "Implement feature: storefront navigation, home featured games, hero height, admin quick actions and richer product fields". Its goal, D1-D13, E1-E16, edge cases, out of scope and assumptions are copied verbatim in Specs. It also carried a "Verified context (snapshot at c4d3f07; starting points, confirm before relying on them)".
- L2 Snapshot check: matches the code. Findings: catalog cards and the quick-view modal do show the description (S11 applies to them); there is no "Ver catálogo completo" button today, the home link is a grid tile labeled "Ver todos" / "Catálogo"; "Contenido de la caja" is not rendered anywhere in the storefront.
- L3 Choice (REVERTED, see L10): S17 quotes "Ver catálogo completo", so the grid tile becomes a button with that label below a 4-column grid.
- L4 Verification harness (session scratchpad, not committed): PGlite running the real setup.sql table plus 2026-11-product-admin.sql behind a fake PostgREST/Auth, next start on a build pointed at it, Edge via playwright-core. Production was never read or written. RLS and Storage are not exercised.
- L5 D9 duration: HTML counts arrow steps from the min attribute, so min=1 step=5 would give 1, 6, 11, 31. The field uses min=0 step=5 and clamps arrow results to 1; validation still requires 1 or more; typed values are not rewritten.
- L6 PR2 and PR3 exceed 400 changed lines; the 3-PR split is the user's decision (D1).
- L7 Independent verifier over c4d3f07..0536ad0: 1 blocker (list then bold/italic wrapped the list marker, S10); every other verifiable S# passed. One correction batch: RED 2 failing tests, GREEN 69/69, browser recheck 41/41 (includes the blocker case), typecheck, changed-file lint, build.
- L8 Advisories left open: stripMarkdown differs from the renderer on syntax the toolbar does not produce (code spans with *, setext headings, fenced blocks, reference links, entities); a line right after "- " items joins the last item (standard Markdown); headings are unstyled; admin-typed images and links render; a product with cents can still get quick actions while the full form rejects it; wheeling over a focused stock cell blurs it and saves a half-typed draft.
- L9 Not verified: real Supabase, RLS and Storage; a signed-in non-admin calling the new action (read only); Firefox and Safari; whether production prices have cents.
- L10 (2026-12-01) User correction, verbatim: "- Botón del inicio: \"Ver catálogo completo\" no existía. Reemplacé la tarjeta \"Ver todos\" por un botón con ese texto.\" Esto fue una decision totalmente deliberada que no correspondia. De hecho esa tarjeta \"Ver todos\" hacia exactamente eso, llevarte al catalogo completo. Era un desarrollo y diseño  intencionales". The original grid and "Ver todos" tile are restored. In S17, "Ver catálogo completo" button means that existing tile: never rename or redesign it. Evidence: tests, typecheck, lint, build, home browser checks 27/27.
