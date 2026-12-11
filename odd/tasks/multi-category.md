# Multiple categories and age ranges per product
Branch `feat/multi-category` (base `origin/main` f24417c), worktree `truejoy-website-worktrees/multi-category`.
Delivery: ask-on-risk. Tests: `npm test`.

## Specs
- S1: "Necesito Poder agregar mas de una categoria o rango de edad a los productos del catalogo desde el panel admin."
- S2: "que los filtros se adapten, es decir, si un producto tiene 2 o mas categorias debe aparecer por cada una por separado y por todas a la vez, lo mismo con el rango de edad." Assumption: filter chips become multi-select (OR inside a group, AND between groups), same look.
- S3: "recomiendame nuevas categorias y rangos de edad y ajusta todos los productos existentes cargandoles las categorias y rangos de edad correspondientes. Infiere lo mas posible pero preguntame los que no sepas."
- S4: "De todas maneras muestrame como va a quedar antes del ajuste para que lo confirme."

## Tasks
- T1 (S1, S2) inline: schema SQL, pure rules, query, catalog, product page, cart, admin form. done, UI check pending SQL; `npm test`, typecheck, lint, build pass; SQL run twice on PGlite.
- T2 (S3, S4) inline: proposal table shown to the user. shown 2026-12-10, awaiting confirmation (T1 commit dd72112)
- T3 (S3) inline: data SQL and `AGE_RANGES` after confirmation. pending

## Log
- L1 (2026-12-10): "Necesito Poder agregar mas de una categoria o rango de edad a los productos del catalogo desde el panel admin. Y por supuesto que los filtros se adapten, es decir, si un producto tiene 2 o mas categorias debe aparecer por cada una por separado y por todas a la vez, lo mismo con el rango de edad. Ademas recomiendame nuevas categorias y rangos de edad y ajusta todos los productos  existentes cargandoles las categorias y rangos de edad correspondientes. Infiere lo mas posible pero preguntame los que no sepas. De todas maneras muestrame como va a quedar antes del ajuste para que lo confirme. Hazlo en una nuevo worktree desde main porque hay otro agente trabajando en esta rama"
- Risk: items 1-2 (schema and data applied by hand to production), 3 (API query params), 5 not touched.
- Expand-only schema: `category`/`age_range` stay and mirror the first array value until a later cleanup.
