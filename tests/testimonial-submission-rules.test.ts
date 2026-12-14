import assert from "node:assert/strict"
import { test } from "node:test"
import { fitWithin, isHoneypotFilled, parseSubmissionInput } from "../lib/testimonial-submission-rules.ts"
import {
  clientIpFromHeaders,
  hashClientIp,
  isPendingPhotoPath,
  isValidTurnstileResult,
  requestHostname,
  resolveTurnstileSecret,
  resolveTurnstileSiteKey,
} from "../lib/testimonial-request-rules.ts"
import { t } from "./translate.ts"

const valid = { author: " Ana ", quote: " Hola\r\nmundo ", email: "", consent: false, website: "" }

test("parseSubmissionInput trims text and turns an empty email into null", () => {
  const parsed = parseSubmissionInput(valid)
  assert.ok(parsed.success)
  assert.deepEqual(parsed.data, { author: "Ana", quote: "Hola\nmundo", email: null, consent: false })
})

test("parseSubmissionInput keeps a valid email and does not require consent", () => {
  const parsed = parseSubmissionInput({ ...valid, email: " ana@example.com ", consent: true })
  assert.ok(parsed.success)
  assert.equal(parsed.data.email, "ana@example.com")
  assert.equal(parsed.data.consent, true)
})

test("parseSubmissionInput reports translated keys, never text", () => {
  const parsed = parseSubmissionInput({ ...valid, author: " ", quote: " ", email: "no-es-email" })
  assert.ok(!parsed.success)
  assert.equal(t(parsed.errors.author!), "Escribe tu nombre")
  assert.equal(t(parsed.errors.quote!), "Escribe tu testimonio")
  assert.equal(t(parsed.errors.email!), "Escribe un email válido o déjalo vacío")
})

test("parseSubmissionInput enforces the length limits", () => {
  const parsed = parseSubmissionInput({
    ...valid,
    author: "a".repeat(121),
    quote: "a".repeat(1501),
    email: `${"a".repeat(250)}@example.com`,
  })
  assert.ok(!parsed.success)
  assert.deepEqual(Object.keys(parsed.errors).sort(), ["author", "email", "quote"])
  assert.ok(parseSubmissionInput({ ...valid, author: "a".repeat(120), quote: "a".repeat(1500) }).success)
})

test("parseSubmissionInput requires a boolean consent and an empty honeypot", () => {
  assert.ok(!parseSubmissionInput({ ...valid, consent: undefined }).success)
  assert.ok(!parseSubmissionInput({ ...valid, consent: "true" }).success)
  assert.ok(!parseSubmissionInput({ ...valid, website: "http://spam" }).success)
})

test("isHoneypotFilled only flags a non-empty website field", () => {
  assert.ok(isHoneypotFilled({ website: "x" }))
  assert.ok(!isHoneypotFilled({ website: "" }))
  assert.ok(!isHoneypotFilled({}))
  assert.ok(!isHoneypotFilled(null))
})

test("fitWithin caps the longest side and never enlarges", () => {
  assert.deepEqual(fitWithin(4000, 3000, 1600), { width: 1600, height: 1200 })
  assert.deepEqual(fitWithin(3000, 4000, 1600), { width: 1200, height: 1600 })
  assert.deepEqual(fitWithin(800, 600, 1600), { width: 800, height: 600 })
  assert.deepEqual(fitWithin(10000, 1, 1600), { width: 1600, height: 1 })
})

test("isPendingPhotoPath only accepts ticket paths", () => {
  const uuid = "1e949949-5239-4ead-ae20-061ee5025967"
  assert.ok(isPendingPhotoPath(`pending/${uuid}.jpg`))
  assert.ok(!isPendingPhotoPath(`pending/${uuid}.png`))
  assert.ok(!isPendingPhotoPath(`pending/../${uuid}.jpg`))
  assert.ok(!isPendingPhotoPath(`testimonials/${uuid}.jpg`))
  assert.ok(!isPendingPhotoPath(`pending/${uuid}.jpg/x`))
  assert.ok(!isPendingPhotoPath(null))
  assert.ok(!isPendingPhotoPath(42))
})

test("clientIpFromHeaders prefers the first forwarded address", () => {
  assert.equal(clientIpFromHeaders(" 1.2.3.4 , 10.0.0.1", "9.9.9.9"), "1.2.3.4")
  assert.equal(clientIpFromHeaders(null, " 9.9.9.9 "), "9.9.9.9")
  assert.equal(clientIpFromHeaders("", null), "unknown")
  assert.equal(clientIpFromHeaders(null, null), "unknown")
})

test("hashClientIp is a stable 64-char hex that depends on the secret", () => {
  const hash = hashClientIp("1.2.3.4", "secreto")
  assert.match(hash, /^[0-9a-f]{64}$/)
  assert.equal(hash, hashClientIp("1.2.3.4", "secreto"))
  assert.notEqual(hash, hashClientIp("1.2.3.4", "otro"))
  assert.notEqual(hash, hashClientIp("1.2.3.5", "secreto"))
})

test("isValidTurnstileResult needs success, the expected action and this site's hostname", () => {
  const ok = { success: true, action: "testimonial", hostname: "truejoy.com" }
  assert.ok(isValidTurnstileResult(ok, "testimonial", "truejoy.com", "production"))
  assert.ok(!isValidTurnstileResult({ ...ok, action: "login" }, "testimonial", "truejoy.com", "production"))
  assert.ok(!isValidTurnstileResult({ ...ok, hostname: "evil.example" }, "testimonial", "truejoy.com", "production"))
  assert.ok(!isValidTurnstileResult(ok, "testimonial", null, "production"))
  assert.ok(!isValidTurnstileResult({ success: true, hostname: "truejoy.com" }, "testimonial", "truejoy.com", "production"))
  assert.ok(!isValidTurnstileResult({ ...ok, success: false }, "testimonial", "truejoy.com", "production"))
  assert.ok(!isValidTurnstileResult({ ...ok, success: "true" }, "testimonial", "truejoy.com", "production"))
  assert.ok(!isValidTurnstileResult(null, "testimonial", "truejoy.com", "production"))
})

test("isValidTurnstileResult accepts the testing-key result only outside production", () => {
  const testing = { success: true, hostname: "example.com", metadata: { result_with_testing_key: true } }
  assert.ok(isValidTurnstileResult(testing, "testimonial", "localhost", "development"))
  assert.ok(!isValidTurnstileResult(testing, "testimonial", "localhost", "production"))
  assert.ok(!isValidTurnstileResult({ ...testing, success: false }, "testimonial", "localhost", "development"))
})

test("requestHostname prefers the forwarded host and drops the port", () => {
  assert.equal(requestHostname("Truejoy.com", "internal:3000"), "truejoy.com")
  assert.equal(requestHostname(null, "localhost:3123"), "localhost")
  assert.equal(requestHostname("a.com, b.com", null), "a.com")
  assert.equal(requestHostname(null, null), null)
})

test("Turnstile keys fall back to the test keys only outside production", () => {
  assert.equal(resolveTurnstileSecret("real", "production"), "real")
  assert.equal(resolveTurnstileSecret(undefined, "production"), null)
  assert.equal(resolveTurnstileSecret("", "production"), null)
  assert.equal(resolveTurnstileSecret(undefined, "development"), "1x0000000000000000000000000000000AA")
  assert.equal(resolveTurnstileSiteKey(undefined, "production"), "0x4AAAAAAGvAZ4IBoAQ9STD-")
  assert.equal(resolveTurnstileSiteKey(undefined, undefined), "1x00000000000000000000AA")
  assert.equal(resolveTurnstileSiteKey("site", "development"), "site")
})
