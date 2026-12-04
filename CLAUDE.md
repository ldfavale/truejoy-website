# Truejoy website

## Purpose
E-commerce storefront for Truejoy's official games (11 titles): catalog with search/filters, product pages, local cart, Supabase auth and profile. Roadmap and phase status live in `PLAN.md` (next: Paddle checkout, Phase 4).

## Stack and non-obvious structure
- Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4, shadcn/Radix (`components/ui/`), Supabase via `@supabase/ssr`. Bootstrapped from v0.
- Read the version-matched docs in `node_modules/next/dist/docs/` before writing Next.js code.
- `next dev` (16.3+) upserts a `<!-- BEGIN:nextjs-agent-rules -->` block into this file; keep project rules outside it and commit the block when it appears.
- `proxy.ts` is Next 16's middleware: refreshes the session and protects `/perfil`. There is no `middleware.ts`.
- Supabase clients: `lib/supabase/server.ts` for Server Components, route handlers and server actions; `lib/supabase/client.ts` only inside `context/auth-context.tsx` and `lib/admin/upload-photo.ts` (photos upload browser → Storage).
- Admin panel (`app/admin/`): role is `app_metadata.role = 'admin'`, enforced by RLS, `proxy.ts` and `requireAdmin`; writes go through the `save_product` RPC. See `docs/product-admin.md`.
- Products: server code calls `queryProducts` (`lib/products-query.ts`) directly; client components fetch `/api/products`, which wraps it. Reuse its accent-insensitive search; do not write a second query path.
- Cart is client-only (localStorage, `context/cart-context.tsx`); there is no orders table yet.
- `app/globals.css` is the live stylesheet; `styles/globals.css` is an unused v0 leftover.

## Commands
- Install: `npm install` (npm only; `package-lock.json`)
- Dev: `npm run dev` · Build: `npm run build` · Typecheck: `npm run typecheck` · Lint: `npx eslint <files>`
- Seed catalog: `npm run seed` (ask first, see Boundaries) · Preview clips: `npm run update-previews` (Python + external video tools)

## Conventions
- Identifiers in English; code comments in Spanish.
- The site is multi-language. Every user-facing string must be translatable through `next-intl` (locale `es-UY`, español neutro con "tú": "Revisa", "Agrega"; las cadenas existentes con voseo se convierten de a poco, no es obligatorio hacerlo de una vez); format dates and currency through the locale, never hardcoded.
- `next-intl` runs without i18n routing: fixed locale, no `[locale]` segment, nothing in `proxy.ts`. Config in `i18n/request.ts` and `lib/i18n/config.ts` (formats, `formatPrice(format, price)`); messages in `messages/es-UY.json` by namespace (`common`, `storefront`, `cart`, `auth`, `profile`, `admin`). Keys are typed (`global.d.ts`): a missing key fails `npm run typecheck`.
- Pure rules and zod schemas return message keys (`lib/i18n/keys.ts`), never text; the UI translates them. Supabase auth errors map by code in `lib/auth-errors.ts`; the raw message goes only to the server log.
- Lint enforces it: `react/jsx-no-literals` plus `no-restricted-syntax` on `aria-label`/`alt`/`placeholder`/`title` in `app/` and `components/` (not `components/ui/`). Strings outside JSX (toasts, WhatsApp text, metadata, data arrays) are not caught: route them through messages by hand.
- Conventional Commits. kebab-case filenames, named component exports.
- UI built only from shadcn/Radix plus brand tokens (`true-orange`, `true-beige-*`, `CloudTitle`); no other UI libraries.
- Validate form/action input with zod (already installed).

## Domain rules and gotchas
- Catalog source of truth is `scripts/seed-db.mjs`. `supabase/setup.sql` and `supabase/seed-extra-products.sql` are stale (wrong prices, 20 fake test products, placeholder `video_url`s): never use them as reference.
- `npm run seed` is not idempotent: every run duplicates all products.
- There is one Supabase project and it is production. No dev database exists yet.
- No migrations yet: schema/RLS changes are SQL files the user applies by hand in the Supabase SQL Editor. Write the SQL to a file and hand it over; never run it.
- `PLAN.md` checkmarks are not proof: verify in code (e.g. Google login is not implemented).

## Tooling
- Vercel: use the Vercel MCP (project `truejoy-website`) for deployments, logs and env vars. Reads are free; any mutation asks first. Fall back to the `vercel` CLI.
- Supabase: no CLI or MCP set up yet; changes go through the user and the dashboard.
- Library docs: context7 before relying on memory.

## Boundaries
- Always: work on a branch and open a PR; run `## Verification` before calling a task done.
- Ask first: `npm run seed`, any SQL that mutates the database, adding or upgrading dependencies (including `npm audit fix`), changing Vercel env vars, domains or project settings.
- Never: push to `main` unless explicitly asked (it deploys to production); commit `.env*`; use `SUPABASE_SERVICE_ROLE_KEY` outside `scripts/`.

## Verification
- Typecheck: `npm run typecheck` · Tests: `npm test` · Lint: `npx eslint <touched files>` · Build: `npm run build` on every task
- Manual check in `npm run dev` when UI or a user flow changed
- E2E: none yet
- Tests live in: `tests/` (pure rules only, `node --test`)
- CI (`.github/workflows/ci.yml`, pull requests): typecheck, lint of changed files, build with placeholder Supabase env, report-only `npm audit`
- Known baseline failures (not regressions): full `npm run lint` fails with 13 errors, mostly `react-hooks/set-state-in-effect`, in `components/catalog-page-client.tsx`, `components/catalog-section.tsx`, `context/*`, `hooks/use-mobile.ts`, `components/ui/*`, `app/perfil/page.tsx`; `npm audit` reports a critical `next` advisory plus high `sharp` and `source-map-js`
- Noisy commands: run through `node ~/.claude/harness/bin/run-quiet.mjs --label <name> -- <cmd>`

## High-risk areas
- Push to `main`: Vercel production deploy, item 5.
- `scripts/seed-db.mjs` / `npm run seed`: service-role writes to the production DB, duplicates rows, item 1.
- `supabase/*.sql` and any schema/RLS change: applied by hand to production, items 1-2.
- `proxy.ts`, `app/auth/actions.ts`, `context/auth-context.tsx`, `lib/supabase/*`: auth and session, item 2.
- `SUPABASE_SERVICE_ROLE_KEY`: seed only, never in app code or `NEXT_PUBLIC_*`, item 2.
- `next.config.mjs`, `package.json`, `.github/workflows/*`: build and delivery, item 5.
- Tests cover only pure rules (not run in CI yet): logic changes in `lib/products-query.ts` and `context/cart-context.tsx` are item 6.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
