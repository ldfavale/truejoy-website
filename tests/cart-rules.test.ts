import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { addLine, setLineQuantity, type CartLine, parseStoredCart } from "../lib/cart-rules.ts"
import type { Product } from "../lib/types.ts"
import messages from "../messages/es-UY.json" with { type: "json" }

const product = (stock: number): Product => ({ id: "p1", stock, price: 100 }) as Product

test("E1: a product with stock 0 is added to the cart", () => {
  assert.deepEqual(addLine([], product(0)), [{ product: product(0), quantity: 1 }])
})

test("E1: adding again keeps counting past the stock", () => {
  const lines = addLine(addLine([], product(0)), product(0))
  assert.equal(lines[0].quantity, 2)
})

test("E3: pressing + on a line whose quantity equals the stock increases it", () => {
  const lines: CartLine[] = [{ product: product(2), quantity: 2 }]
  assert.equal(setLineQuantity(lines, "p1", 3)[0].quantity, 3)
})

test("edge: quantity 0 or less removes the line", () => {
  const lines: CartLine[] = [{ product: product(2), quantity: 1 }]
  assert.deepEqual(setLineQuantity(lines, "p1", 0), [])
})

test("E4: the product page has a single info line with the exact shipping text", () => {
  assert.equal(messages.storefront.product.shipping, "Envíos a todo Uruguay")
  const keys = Object.keys(messages.storefront.product)
  for (const gone of ["securePurchase", "inspired", "inStock", "outOfStock"]) {
    assert.ok(!keys.includes(gone), gone)
  }
})

test("D11: unused stock keys are deleted, checkout keys are kept", () => {
  assert.ok(!("outOfStock" in messages.storefront.addToCart))
  assert.ok(!("outOfStockLabel" in messages.storefront.addToCart))
  assert.ok(!("stock" in messages.storefront.catalog))
  assert.ok(!("outOfStock" in messages.storefront.catalog))
  for (const key of ["checkout", "checkoutLabel", "checkoutSoon"]) assert.ok(key in messages.cart, key)
})

test("D1: storefront sources never read product stock", () => {
  const files = [
    "../components/catalog-page-client.tsx",
    "../components/cart-drawer.tsx",
    "../context/cart-context.tsx",
    "../app/productos/[slug]/page.tsx",
    "../app/productos/[slug]/add-to-cart-button.tsx",
  ]
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8")
    assert.ok(!/\.stock\b/.test(source), file)
  }
})

test("E5: the checkout button is hidden behind a false SHOW_CHECKOUT flag", () => {
  const source = readFileSync(new URL("../components/cart-drawer.tsx", import.meta.url), "utf8")
  assert.match(source, /const SHOW_CHECKOUT = false/)
  assert.match(source, /SHOW_CHECKOUT && \(/)
})

test("E8: the home 'Ver todos' tile has no 'Catálogo' label and keeps its link", () => {
  assert.ok(!("catalog" in messages.storefront.home.catalog))
  const source = readFileSync(new URL("../components/catalog-section.tsx", import.meta.url), "utf8")
  assert.ok(!source.includes('t("catalog")'))
  assert.match(source, /href="\/productos"/)
})

test("a cart saved with a single category keeps showing it", () => {
  const stored = JSON.stringify([{ product: { id: "1", category: "Juegos Familiares" }, quantity: 1 }])
  assert.deepEqual(parseStoredCart(stored)[0].product.categories, ["Juegos Familiares"])
})
