# SEO improvements

## Objective
Help truejoyhome.com rank for niche searches (juegos de mesa cristianos / bíblicos) and stop being confused with truejoygames.com.

## Decisions (user)
- Home title: `True Joy - Juegos de mesa bíblicos`. Meta description stays as is.
- Home h1: `Juegos para todos` (the hero tagline, same look). Changed back from "Juegos de mesa bíblicos para todos" on user request.
- Product titles stay `{name} - True Joy` (no keywords added).
- No "Uruguay" in titles (keep open to other countries); Uruguay/Maldonado only in structured data.

## Constraints
- Spanish copy via next-intl messages (es-UY, "tú"); code comments in Spanish; Conventional Commits.
- No new dependencies. Branch `claude/pensive-maxwell-bjhsvk`. No push to main.
- TDD: not configured (source: none); runner `npm test` (node --test) for pure rules in `tests/`.

## Tasks
- [x] T1 Home title → "True Joy - Juegos de mesa bíblicos" (`common.metadata.title`)
- [x] T2 Organization/OnlineStore + WebSite JSON-LD on home (pure fns in `lib/seo.ts` + tests)
- [x] T3 Product + BreadcrumbList JSON-LD on product pages (pure fns + tests)
- [x] T4 h1: home tagline → h1 "Juegos para todos"; catalog title → h1 (CloudTitle `as` prop)
- [x] T5 Review `alt` of product photos

## Verification
`npm run typecheck`, `npm test`, `npx eslint <touched files>`, `npm run build`; validate JSON-LD with Google Rich Results on the PR preview.

## Route
Inline (small, understood edits; delegation skipped deliberately, session tool guidance forbids spawning agents unasked).

## Progress / evidence
- T1+T4 (one commit, both only touch copy/headings): typecheck ✓, npm test 63 pass ✓, eslint of touched files ✓, build ✓ (placeholder Supabase env). Browser check: one h1 on home ("Juegos de mesa bíblicos para todos"), title "True Joy - Juegos de mesa bíblicos"; on 360px the h1 wraps to 2 lines with text-balance. Local screenshots were flaky only because Supabase is a placeholder (500 on /api/products).
- T2: typecheck ✓, npm test ✓ (2 new tests in tests/seo.test.ts), eslint ✓, build ✓. Served home HTML has 1 valid ld+json block (@graph: OnlineStore + WebSite, Maldonado/UY, sameAs Instagram). Gotcha: `pkill -f "next start"` leaves `next-server` alive; kill it by PID or later checks hit a stale build.
- T3: typecheck ✓, npm test 143 pass / 0 fail ✓ (3 new tests: UYU price, stock → availability, absolute images, breadcrumbs), eslint ✓, build ✓. NOT verified in a browser: local env has no real Supabase, so no product page renders; validate with Google Rich Results on the PR preview.
- T5: reviewed all <Image> usages. Product photos already get "{name} - foto X de Y" (messages photoAlt); catalog/cart/modal use product.name; thumbnails and clouds are decorative (alt=""). No code change needed.
- Route per task: all inline.
- Commits: 915f8f3 (T1+T4), 4bb1d80 (T2), a84b356 (T3). Delivery: ~330 authored lines, under the 400 budget → single PR.

- Hero line breaks (user request): mobile quote in 3 lines and h1 in 2 via split i18n keys + `md:` toggles. Measured in Chromium: 360px and 390px → quote ["El corazón alegre","es una buena","medicina..."], h1 ["Juegos de mesa","bíblicos para todos"]; 1280px → quote 2 lines, h1 1 line. typecheck ✓, eslint ✓, build ✓. Native review: medium risk, user declined for this candidate.

- User dropped the keyword text block idea (no code written).

## Next step
Open PR (user decision), validate JSON-LD in Google Rich Results on the preview, then request indexing in Search Console. Out of scope for now: blog/keyword text block, Facebook in sameAs.
