# Multiple categories and age ranges per product
Branch `feat/multi-category` (base `origin/main` f24417c), worktree `truejoy-website-worktrees/multi-category`.
Delivery: ask-on-risk. Tests: `npm test`.

## Specs
- S1: "Necesito Poder agregar mas de una categoria o rango de edad a los productos del catalogo desde el panel admin."
- S2: "que los filtros se adapten, es decir, si un producto tiene 2 o mas categorias debe aparecer por cada una por separado y por todas a la vez, lo mismo con el rango de edad." Superseded by L5: the catalog chips select one category and one age range at a time.
- S3: "recomiendame nuevas categorias y rangos de edad y ajusta todos los productos existentes cargandoles las categorias y rangos de edad correspondientes. Infiere lo mas posible pero preguntame los que no sepas."
- S4: "De todas maneras muestrame como va a quedar antes del ajuste para que lo confirme."

## Tasks
- T1 (S1, S2) inline: schema SQL, pure rules, query, catalog, product page, cart, admin form. done, UI check pending SQL; `npm test`, typecheck, lint, build pass; SQL run twice on PGlite.
- T2 (S3, S4) inline: proposal table shown and confirmed 2026-12-10 (L3).
- T3 (S3) inline: data SQL and age ranges prepared (e7c1e09), verified on PGlite; user applies it after deploy. done (applied 2026-12-10)

## Log
- L1 (2026-12-10): "Necesito Poder agregar mas de una categoria o rango de edad a los productos del catalogo desde el panel admin. Y por supuesto que los filtros se adapten, es decir, si un producto tiene 2 o mas categorias debe aparecer por cada una por separado y por todas a la vez, lo mismo con el rango de edad. Ademas recomiendame nuevas categorias y rangos de edad y ajusta todos los productos  existentes cargandoles las categorias y rangos de edad correspondientes. Infiere lo mas posible pero preguntame los que no sepas. De todas maneras muestrame como va a quedar antes del ajuste para que lo confirme. Hazlo en una nuevo worktree desde main porque hay otro agente trabajando en esta rama"
- Risk: items 1-2 (schema and data applied by hand to production), 3 (API query params), 5 not touched.
- Expand-only schema: `category`/`age_range` stay and mirror the first array value until a later cleanup.
- L2 (2026-12-10): "Mejor utiliza estos rangos: [imagen: 0-2 años, 2 a 4 años, 4 a 6 años, 6 a 8 años, 8 a 10 años, 10+, +16, +18] Quien soy: 6 en adelante Didacticos: 4-6 Pali-Pali: 9 en adelante Charlas de mesa: 12 en adelante ¿Recuerdas? no didacticos: 6 en adelante"
- L2 assumptions: 9+ maps to the "8 - 10" bucket upwards and 12+ to "10+" upwards; the 13 published products only. Data SQL prepared, to apply after deploy.
- L3 (2026-12-10): "si" (confirms the table, Pali Pali shown as 8+ and Charlas as 10+).
- Verification (2026-12-10): independent verifier, S1/S2/S4 pass, S3 pending data SQL; one blocker (legacy cart category) fixed with a regression test.
- L4 (2026-12-10): "aplicalas con el mcp". Both SQL files applied to production with the Supabase MCP; data written to the new columns only, so the deployed code is unaffected. T3 done.
- L5 (2026-12-10): "Que al editar el juego le pueda poner varias categorias o rango de edad pero al seleccionar en el catalogo que no se sumen las categorias o rangos de edad a la seleccion sino que se seleccione una a la vez"
