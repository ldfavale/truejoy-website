import assert from "node:assert/strict"
import { test } from "node:test"
import { parseContactInput, type ContactFormInput } from "../lib/contact-schema.ts"
import { buildContactEmail, sendContactEmail } from "../lib/contact-email.ts"
import { whatsappUrl, WHATSAPP_PHONE } from "../lib/whatsapp.ts"
import { t } from "./translate.ts"

const valid: ContactFormInput = {
  name: "José Núñez",
  email: "jose@example.com",
  message: "Hola, quiero saber más.",
  website: "",
}
const env = { RESEND_API_KEY: "re_test", CONTACT_TO_EMAIL: "inbox@example.com" }

function fakeFetch(status = 200) {
  const calls: { url: string; init: RequestInit }[] = []
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return new Response(status === 200 ? '{"id":"1"}' : '{"message":"boom"}', { status })
  }) as typeof fetch
  return { calls, impl }
}

test("E1: un mensaje válido manda un mail con asunto, reply_to y texto plano", async () => {
  const parsed = parseContactInput(valid)
  assert.ok(parsed.ok && !parsed.spam)
  const { calls, impl } = fakeFetch()
  await sendContactEmail(parsed.data, env, impl, new Date("2026-12-01T15:30:00Z"))

  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, "https://api.resend.com/emails")
  assert.equal((calls[0].init.headers as Record<string, string>).Authorization, "Bearer re_test")
  const body = JSON.parse(calls[0].init.body as string)
  assert.equal(body.from, "Truejoy <contacto@truejoyhome.com>")
  assert.deepEqual(body.to, ["inbox@example.com"])
  assert.equal(body.reply_to, "jose@example.com")
  assert.equal(body.subject, "Nuevo mensaje de contacto — José Núñez")
  assert.ok(body.text.includes("Nombre: José Núñez"))
  assert.ok(body.text.includes("Email: jose@example.com"))
  assert.ok(body.text.includes("Hola, quiero saber más."))
  assert.ok(body.text.includes("2026"), "la fecha sale en es-UY")
  assert.equal(body.html, undefined)
})

test("E1: los textos del toast son los acordados", () => {
  assert.equal(t("storefront.home.contact.sent"), "¡Mensaje enviado con éxito! ✉️")
  assert.equal(
    t("storefront.home.contact.sentDescription", { name: "José Núñez", email: "jose@example.com" }),
    "Gracias José Núñez, nos pondremos en contacto a jose@example.com a la brevedad.",
  )
})

test("E2: con el señuelo lleno se acepta sin datos para enviar", () => {
  const parsed = parseContactInput({ ...valid, website: "http://spam.example" })
  assert.ok(parsed.ok && parsed.spam)
})

test("E3: un campo vacío devuelve 'Por favor completa todos los campos'", () => {
  for (const field of ["name", "email", "message"] as const) {
    for (const empty of ["", "   "]) {
      const parsed = parseContactInput({ ...valid, [field]: empty })
      assert.ok(!parsed.ok)
      assert.equal(t(parsed.error), "Por favor completa todos los campos")
    }
  }
})

test("E4: email inválido, mensaje corto o largo y nombre largo se rechazan con su clave", () => {
  const cases: [Partial<ContactFormInput>, string][] = [
    [{ email: "no-es-un-email" }, "emailInvalid"],
    [{ email: `${"a".repeat(250)}@x.co` }, "emailInvalid"],
    [{ message: "corto" }, "messageTooShort"],
    [{ message: "x".repeat(5001) }, "messageTooLong"],
    [{ name: "n".repeat(101) }, "nameTooLong"],
  ]
  for (const [override, key] of cases) {
    const parsed = parseContactInput({ ...valid, ...override })
    assert.ok(!parsed.ok)
    assert.equal(parsed.error, `storefront.home.contact.errors.${key}`)
    assert.ok(t(parsed.error).length > 0)
  }
  // Los límites exactos son válidos
  assert.ok(parseContactInput({ ...valid, message: "x".repeat(10) }).ok)
  assert.ok(parseContactInput({ ...valid, message: "x".repeat(5000) }).ok)
  assert.ok(parseContactInput({ ...valid, name: "n".repeat(100) }).ok)
})

test("recorta espacios antes de validar y enviar", () => {
  const parsed = parseContactInput({ ...valid, name: "  Ana  ", message: "  hola, mundo!  " })
  assert.ok(parsed.ok)
  assert.equal(parsed.data.name, "Ana")
  assert.equal(parsed.data.message, "hola, mundo!")
})

test("E5: error de Resend o clave ausente lanza, y el mensaje de error es el acordado", async () => {
  await assert.rejects(sendContactEmail(valid, env, fakeFetch(500).impl), /500/)
  const { calls, impl } = fakeFetch()
  await assert.rejects(sendContactEmail(valid, { CONTACT_TO_EMAIL: "a@b.co" }, impl))
  await assert.rejects(sendContactEmail(valid, { RESEND_API_KEY: "k" }, impl))
  assert.equal(calls.length, 0, "sin configuración no se llama a Resend")
  assert.equal(
    t("storefront.home.contact.errors.sendFailed"),
    "No pudimos enviar tu mensaje. Prueba de nuevo en un rato o escríbenos a truejoyproject@gmail.com",
  )
})

test("E6: el HTML del visitante viaja como texto literal", () => {
  const email = buildContactEmail({ ...valid, message: '<a href="x">hi</a> 🎉' }, "inbox@example.com", new Date())
  assert.ok(email.text.includes('<a href="x">hi</a> 🎉'))
  assert.equal("html" in email, false)
})

test("un salto de línea en el nombre no rompe el asunto", () => {
  const email = buildContactEmail({ ...valid, name: "Ana\r\nBcc: x@y.co" }, "inbox@example.com", new Date())
  assert.equal(/[\r\n]/.test(email.subject), false)
})

test("E7: el enlace de WhatsApp usa el número del carrito y el texto codificado", () => {
  assert.equal(WHATSAPP_PHONE, "59891369739")
  assert.equal(
    whatsappUrl(t("storefront.home.contact.whatsappMessage")),
    `https://wa.me/59891369739?text=${encodeURIComponent("¡Hola! Quería hacerles una consulta.")}`,
  )
})
