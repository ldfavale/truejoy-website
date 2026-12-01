# Feature: next-intl migration (Spanish only)
Base: main d0744f6. Branch `feat/next-intl`. Delivery: ask-on-risk (forecast well over 400 authored lines; chain strategy pending the user's choice before the first commit).
Test runner: `npm test` (`node --test`, pure rules only). UI parity: before/after SSR text snapshot (`scratchpad/snapshot.mjs`) plus code review of client-only views.

## Specs
Goal (verbatim): make every user-facing string translatable through next-intl, as CLAUDE.md requires, without changing anything the user sees today. This prepares the site for a second language later.

Decisions (made by the user, binding, verbatim)
- S1 (D1): Spanish only in this migration. No second language and no translations. Adding a language later is one more messages file.
- S2 (D2): No locale prefix in URLs, no locale cookie, no switcher, no browser detection. The locale is fixed (next-intl without i18n routing). `app/` routes do not move to `app/[locale]/`, and the locale logic stays out of `proxy.ts` (auth zone).
- S3 (D3): The locale is `es-UY`, with Rioplatense voseo and currency `UYU`. `<html lang>` becomes `es-UY`. Fix CLAUDE.md, which says `es-AR`.
- S4 (D4): Product content (name, description, category in the DB) is not translated. No schema changes.
- S5 (D5): The admin panel is included. Store, cart, auth, profile and admin are all migrated.
- S6 (D6): Strings move verbatim, byte for byte, with no rewording. Any typo found is reported to the user, not fixed.
- S7 (D7): A single file `messages/es-UY.json`, organized by namespaces (`common`, `storefront`, `cart`, `auth`, `profile`, `admin`). Delete `lib/admin/messages.ts` and `lib/storefront-messages.ts`; no two systems coexist.
- S8 (D8): Pure rules and zod schemas return message keys (for example `"admin.errors.nameRequired"`) and the UI translates them. Pure rules do not depend on next-intl. Tests assert keys.
- S9 (D9): Supabase auth errors are mapped by error code to translated messages. The raw Supabase message goes only to the server log, never to the user.
- S10 (D10): Message keys are typed (next-intl AppConfig), so `npm run typecheck` fails on a key that does not exist.
- S11 (D11, amended by the user 2026-12-01, see L2): `react/jsx-no-literals` as an error in `app/` and `components/` (excluding `components/ui/`) WITHOUT `noAttributeStrings`, plus core `no-restricted-syntax` erroring on string literals in `aria-label`, `alt`, `placeholder`, `title`. Allowed strings: `$`, `·`, `—`, `×`, `/`. No new dependency.
- S12 (D12): Prices and dates go through the next-intl formatter, with a shared currency format. The visible output is identical to today's.
- S13 (D13): Translated: page metadata (`title` and `description`), the text the WhatsApp button prefills, toasts, and API messages that reach the screen. Not translated: `console.error` and server logs (they stay in Spanish).

Behavior examples (each one becomes a test, verbatim)
- S14 (E1): Given a product priced at 1200, when its price is rendered, then it shows exactly `formatPrice(1200)`'s current output, `$ 1.200`: no decimals and no `UYU`.
- S15 (E2): Given the admin name rule, when the name is empty, then the rule returns the key for the message whose es-UY text is `"Ingresá un nombre"`, and the UI shows `"Ingresá un nombre"`.
- S16 (E3): Given login with a wrong password, when Supabase answers with invalid credentials, then the user sees `"El email o la contraseña no son correctos."` and the Supabase message appears only in the server log.
- S17 (E4): Given registration with an email that already exists, then the user sees `"Ya existe una cuenta con ese email."`
- S18 (E5): Given Supabase rejects a weak password, then the user sees `"Elegí una contraseña más segura."`
- S19 (E6): Given login with an unconfirmed email, then the user sees `"Todavía no confirmaste tu email. Revisá tu bandeja de entrada."`
- S20 (E7): Given Supabase answers with a rate limit, then the user sees `"Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo."`
- S21 (E8): Given any other auth error, then the user sees `"No pudimos completar la operación. Probá de nuevo."`
- S22 (E9): Given a component with literal text in JSX or in `aria-label`, `alt`, `placeholder` or `title`, when lint runs, then `react/jsx-no-literals` fails. (Attributes enforced by `no-restricted-syntax` per S11.)
- S23 (E10): Given code that uses a message key that does not exist, when `npm run typecheck` runs, then it fails.
- S24 (E11): Given any page in the site (home, catalog, product, login, register, profile, cart, admin list and form, error and not-found pages), when it renders after the migration, then its visible text, metadata and accessibility attributes are identical to before.
- S25 (E12): Given the root layout, then `<html lang="es-UY">`.

Edge cases (verbatim): texts with counts (cart counter) → ICU plurals, same visible output as today. `/productos/<uuid>` 301, `/perfil` protection and `/admin` gate → unchanged; `proxy.ts` is not touched. Validation messages shown both on client and server → the same key is translated where it is shown.
Out of scope: second language, locale prefix/switcher/detection, translating DB content, multi-language SEO, rewording copy.
Assumptions: all messages passed to the client provider; no feature flag (rollback = revert). Supabase codes confirmed in installed `@supabase/auth-js` error-codes.d.ts: `invalid_credentials`, `user_already_exists`, `email_exists`, `weak_password`, `email_not_confirmed`, `over_request_rate_limit`, `over_email_send_rate_limit`. Finding: there are no `error.tsx` / `not-found.tsx` files in `app/` (Next default pages render), so nothing to migrate there.

## Tasks
- [x] T1 S1-S3,S10,S12,S13,S23,S25 — foundation: request config, plugin, provider, AppConfig typing, price/date formats, root metadata, `lang`, CLAUDE.md. Route: inline. Evidence: typecheck green; E10 probe `tests/i18n-keys.typecheck.ts`; SSR `lang="es-UY"`.
- [x] T2 S8,S9,S14-S21 — pure rules return keys (product-schema, list-rules, product-rules), `lib/auth-errors.ts`, tests. Route: inline. RED: 6 failing before the change; GREEN: 84/84.
- [x] T3 S5-S7 — admin UI on next-intl; `lib/admin/messages.ts` deleted. Route: inline.
- [x] T4 S6,S7,S12,S13 — storefront, cart, auth and profile UI; `lib/storefront-messages.ts` deleted. Route: inline.
- [x] T5 S11,S22,S24 — lint rules (`tests/i18n-lint.test.ts`), parity check. Route: inline.
Commits: pending the user's delivery choice (forecast ~1890 authored lines).
Route evidence: units share `messages/es-UY.json` (single owner) and typed keys, so they are not disjoint; no writer trigger.

## Log
- L1 (2026-12-01, user request verbatim, abridged to the spec above which quotes it verbatim): "Implement feature: next-intl migration (Spanish only)" — full decisions D1-D13, examples E1-E12, edge cases, out of scope, assumptions and verified context as quoted in Specs.
- L2 (2026-12-01): probe showed `noAttributeStrings: true` flags 797 attribute strings (541 `className`). User chose: "Scoped rule (Recommended)" — jsx-no-literals without noAttributeStrings + `no-restricted-syntax` for `aria-label|alt|placeholder|title`.
- L3: baseline SSR snapshot taken from the running dev server (port 3001) into scratchpad `before/` for 13 routes.
- L4: after snapshot on the same 13 routes: the only difference is `LANG es` → `LANG es-UY` (S25). Text, metadata, aria-label/alt/placeholder/title identical (S24 for SSR views).
- L5: verbatim check: 336 text fragments of messages/es-UY.json found byte-for-byte in HEAD source; 3 composed strings ("Ampliar foto: {alt}", "Panel admin - True Joy", "Fotos ({count}/{max})") render identically. E3-E8 texts are new by spec.
- L6: deviations to report: es-UY writes "setiembre" where es-AR wrote "septiembre" (profile "Miembro desde", D3 vs D12); E3/E6/E7 replace the old client texts ("Email o contraseña incorrectos.", "Debés confirmar tu email…", "Demasiados intentos…"); "Password should be at least" now shows E5; email_address_invalid keeps "El email ingresado no es válido."; validation_failed falls to E8. Client receives all messages (~17 KB more HTML per page).
- L7: copy inconsistencies found, not fixed (D6): tú instead of voseo in contact intro/placeholder/toast ("Nos encantaría saber de ti… Si tienes…", "Escribe tu mensaje...", "Por favor completa todos los campos"), catalog metadata ("Explora… Filtra"), catalog empty hint ("Intenta… escribe"); "Mi Perfil" vs "Mi perfil"; "Añadir al Carrito" vs "Añadir al carrito".
