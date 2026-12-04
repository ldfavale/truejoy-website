# Feature: storefront pre-launch polish
Branch: `claude/storefront-pre-launch-polish-1zvfn4` (base 34f20be). Delivery: single branch, PR only if the user asks.
Test runner: `npm test` (`node --test`, pure rules only; source: package.json). TDD: not configured; ordinary functional checks. UI: Playwright against fake data, never production.
Forecast: ~350 authored changed lines (under the ~400 slice budget).

## Goal
Purchases go through WhatsApp: stock invisible, Paddle checkout hidden, mobile layout fixed on product, catalog and home.

## Decisions (binding, from the user)
D1 stock invisible in storefront (stays in DB/admin) · D2 "Agregar" always enabled, cart "+" uncapped, stock 0 listed · D3 remove every stock indicator · D4 shipping line exactly "Envíos a todo Uruguay", drop securePurchase/inspired · D5 mobile margin `px-4` below sm, `px-6` from sm on catalog and product card · D6 product image full-bleed in card on mobile · D7 checkout behind a false flag, keys kept · D8 scroll-to-top only on `/productos` · D9 tutorials title unclipped at 360px + denser mobile clouds · D10 remove "Catálogo" under "Ver todos" · D11 delete unused keys, keep checkout keys.

## Tasks
- [x] T1 Stock invisible: cart rules without stock cap (pure `lib/cart-rules.ts` + tests E1/E3), catalog, product page, add-to-cart, cart drawer, message keys (D1-D4, D11). Route: inline (small files, already understood).
- [x] T2 Checkout flag `SHOW_CHECKOUT` false in cart drawer (D7, E5).
- [x] T3 Mobile margins + full-bleed product image (D5, D6).
- [x] T4 Scroll-to-top on `/productos` + pure visibility rule + test (D8, E6).
- [x] T5 Home: tutorials title/clouds at 360px (D9, E7) and "Ver todos" tile (D10, E8, home `catalog` key).

## Acceptance
`npm run typecheck`, `npm test`, `npx eslint <touched>`, `npm run build` green (known baseline lint failures excluded); Playwright check at 360px for E1-E8.

## Progress / evidence
T1 d746927 · T2 c751445 · T3 d006001 · T4 36a822e · T5 see `git log` (home fix). Routes: all inline (small, already-understood edits).
Checks: `npm test` pass, `npm run typecheck` pass, `npm run build` pass (placeholder env), eslint on touched files clean except baseline `react-hooks/set-state-in-effect` in `context/cart-context.tsx` (pre-existing, line untouched).
Browser (Playwright, 360px, mocked `/api/products`): E1, E3, E5, E6 and 16px margin observed. E7: title text 277px in 328px box (was 443px). D9 chosen by screenshots: 3x20 generated clouds at 120px (a 2x22 at 110px was visibly sparser).
Not browser-verified: product page (E2, E4, D6 full-bleed) — needs Supabase data; covered by typecheck/source tests only.
