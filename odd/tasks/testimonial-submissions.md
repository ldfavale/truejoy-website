# Testimonials: public submissions
Branch `claude/wizardly-mayer-ku22w6` (from main 61128d7). Delivery: ask-on-risk. TDD: off (no project config); runner `npm test`.

## Objective
Visitors (no account) can send a testimonial from the home page; it lands unpublished and admins review, publish, sort and delete testimonials.

## Specs (user decisions, 2026-12-14)
- S1: subtle "Cuéntanos tu testimonio" link in the testimonials section opens a modal.
- S2: fields: name, text (max 1500), photo OPTIONAL, email optional and never published, consent checkbox (unchecked by default).
- S3: anyone can submit (no session). Anti-abuse: Cloudflare Turnstile verified server-side, honeypot, per-IP and global rate limits.
- S4: the database accepts no direct anonymous writes: the insert RPC requires a server-only secret (`TESTIMONIAL_SUBMIT_SECRET`); photos go to a private bucket through single-use upload tickets.
- S5: the database refuses publishing a testimonial without consent; web consent is immutable.
- S6: admin list sorted newest first by default; sortable by date, status and consent (table sort only, no manual order).
- S7: admins can delete any testimonial (web or admin-created), including its photos.
- S8: user authorized applying SQL through the Supabase MCP and using any MCP/CLI available.

## Tasks
- T1 SQL file + apply via Supabase MCP + store secret hash - inline (security-critical, one file)
- T2 Pure rules and tests (zod submission schema, sort parsing, IP hash, Turnstile response check) - delegated writer
- T3 Submission backend: Turnstile verification, server actions, RPC calls - delegated writer
- T4 Public UI: link + modal + photo resize/EXIF strip in browser, carousel fallback without photo - delegated writer
- T5 Admin: sort, consent/date columns, email + private photo, promote photo on publish, delete - delegated writer
- T6 Docs, env example, verification (typecheck, lint, tests, build, manual dev check) - delegated + parent spot check

## Progress
- T1 done: SQL applied to production via Supabase MCP (migration `testimonial_submissions`), secret hash stored in `private.settings`. Anonymous checks passed: wrong secret 42501, upload without ticket blocked by RLS, PNG rejected, overwrite rejected, ticket reuse rejected, anon cannot read contacts, pending rows or signed URLs, anon delete no-op; publishing without consent and changing web consent blocked. Leftover: 1px test object `testimonial-submissions/pending/1e949949-5239-4ead-ae20-061ee5025967.jpg` (SQL delete is blocked; remove from Storage dashboard).
- T2-T6 done by delegated writer: 6ae9c41, 611f39d, 35f4e3e, 9a7fb95 (typecheck, tests, eslint on touched files, build with placeholder env: pass).
- Parent spot check: real browser submission with photo through `next dev` against production DB with Turnstile test keys. Found and fixed: Cloudflare test keys return no `action`, so dev submissions always failed; testing-key results are now accepted only outside production. After fix: tests 159/159 pass, typecheck and lint pass, submission succeeds; row is unpublished `web`, consent stored, email in contacts, 60 KB re-encoded JPEG in the private bucket.
- Not exercised: admin publish (photo copy) and delete, which need an admin session. The E2E row "E2E TEST" is left unpublished for the user to try publish and delete.
- Pending: `.env.example` (blocked by permissions), Turnstile widget and Vercel env vars (user), PR.
- Turnstile existing widget (user, 2026-12-14): site key 0x4AAAAAAGvAZ4IBoAQ9STD- set as production default; siteverify now also requires hostname == request host (per Cloudflare guide); timeout 10s. Secret retrieval via Wrangler not applicable (Vercel destination, no Wrangler/Cloudflare auth here): user stores TURNSTILE_SECRET_KEY in Vercel. Review of 12c9673 range: approved (1 lens), advisories R3-photo-promotion-untested, R3-remove-photo-resurrected.
- fec1566 + 82a7b48 (delegated writer): admin removing/replacing a web photo now discards the pending photo (keepPendingPhoto + pendingPhotoAction); tests for publishWithPendingPhoto/discardPendingPhoto with a fake client; public photo hint removed. Parent spot check: npm test 176/176.
