# Testimonials: carousel and admin section
Branch `feat/testimonials-admin` (from main 23d3b5b). Delivery: ask-on-risk, one PR. Tests: `npm test`.

## Specs
- S1: "dejalo con el carrousel como antes y con las fotos de 80px como antes"
- S2: "que la foto del seleccionado quede mas grande en el medio"
- S3: "crea en el panel admin una saccion para cargar los testimonios"
- S4 (assumption): a testimonial has name, text, one photo and a published switch; no hard delete, as with products.
- S5 (assumption): the Gerardo y Yasmir testimonial keeps being one entry with both signed quotes.
- S6 (constraint, CLAUDE.md): schema/RLS changes are a SQL file the user applies by hand; never run it.

## Tasks
- T1 SQL: table, RLS, Storage insert policy, seed row (S3-S6) - inline - done (6ac90c2, f40994d, ab874c8)
- T2 Pure rules and tests (S1-S4) - inline - done (6ac90c2, f40994d, ab874c8)
- T3 Public carousel fed from the database (S1, S2, S5) - inline - done (6ac90c2, f40994d, ab874c8)
- T4 Admin section and docs (S3, S4) - inline - done (6ac90c2, f40994d, ab874c8)
- T5 Independent verification (RLS/permissions, high-risk items 1-2) - delegated - done: S2 blocker closed on second recheck

## Log
L1: "Si dejalo con el carrousel como antes y con las fotos de 80px como antes y que la foto del seleccionado quede mas grande en el medio. Ademas crea en el panel admin una saccion para cargar los testimonios"
- PR #25 was already merged, hence a new branch.
- Verification of 6ac90c2: S2 blocker (row wrapped on 375px with 4+ items) fixed with a single-row window; stale edit forms now rejected. Recheck pending.
- ab874c8: recheck passed at 375px and 1280px. Native review declined by the user for this candidate. Pending: apply the SQL, push and PR.
- 2026-12-10: at the user's request ("crea tu la tabla en supabase con el mcp") the SQL file was applied to production via the Supabase MCP; RLS, policies and the seed row verified. Pending: push and PR.
