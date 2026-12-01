import assert from "node:assert/strict"
import { test } from "node:test"
import { formatPrice } from "../lib/i18n/config.ts"
import { format, t } from "./translate.ts"

// Salida de formatPrice(1200) antes de la migración (Intl es-UY, UYU, sin decimales)
const BEFORE_MIGRATION = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})
  .format(1200)
  .replace(/^UYU\s*/, "$ ")
  .replace(/^\$UY\s*/, "$ ")

test("E1: a price of 1200 renders exactly as before: no decimals and no UYU", () => {
  const shown = formatPrice(format, 1200)
  assert.equal(shown, BEFORE_MIGRATION)
  assert.equal(shown.replace(/\s/g, " "), "$ 1.200")
  assert.ok(!shown.includes("UYU"))
})

test("edge: cart counter keeps its visible text through ICU plurals", () => {
  // Antes: `Subtotal (${n} ${n === 1 ? "producto" : "productos"})`
  assert.equal(t("cart.subtotal", { count: 1 }), "Subtotal (1 producto)")
  assert.equal(t("cart.subtotal", { count: 3 }), "Subtotal (3 productos)")
})

test("D13: WhatsApp prefilled text keeps its exact wording", () => {
  const price = formatPrice(format, 18900)
  assert.equal(
    t("storefront.whatsapp.message", { productName: "Pregunta Te Ti", price, url: "https://x.test/p" }),
    `¡Hola True Joy! 🎲 Me interesa consultar/solicitar el juego:\n\n*Pregunta Te Ti*\nPrecio: ${price}\n\nEnlace: https://x.test/p`,
  )
  const line = t("cart.whatsappItem", { quantity: "2", productName: "Pregunta Te Ti", price })
  assert.equal(line, `• 2x *Pregunta Te Ti* (${price})`)
  assert.equal(
    t("cart.whatsappMessage", { items: `${line}\n`, total: price }),
    `¡Hola True Joy! 🎲 Me interesa encargar los siguientes juegos:\n\n${line}\n\n*Total:* ${price}\n\n¿Me indican cómo coordinar el pago (Transferencia / Mercado Pago) y el envío en Uruguay?`,
  )
})
