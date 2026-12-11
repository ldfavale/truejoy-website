import assert from "node:assert/strict"
import { test } from "node:test"
import { parseProductInput, type ProductFormInput } from "../lib/product-schema.ts"
import { t } from "./translate.ts"

const base: ProductFormInput = {
  id: "3f2b8c1e-9a4d-4c7b-8e21-5d6f7a8b9c0d",
  name: "Quién Soy",
  slug: "quien-soy",
  description: "",
  price: "890",
  compareAtPrice: "",
  stock: "0",
  categories: ["  Juegos Familiares  ", "Memoria", "Memoria"],
  ageRanges: ["6 - 12", "12 - 120"],
  playersMin: "",
  playersMax: "",
  durationMinutes: "",
  sku: "",
  contents: "",
  tutorialUrl: "",
  isActive: true,
  featured: false,
  media: [{ url: "/images/products/quien-soy.jpg", alt: "" }],
}

const errorsFor = (patch: Partial<ProductFormInput>) => {
  const result = parseProductInput({ ...base, ...patch })
  return result.success ? {} : result.errors
}

test("valid input is normalized to database columns", () => {
  const result = parseProductInput(base)
  assert.ok(result.success)
  assert.equal(result.data.product.price, 890)
  assert.equal(result.data.product.stock, 0)
  assert.deepEqual(result.data.product.categories, ["Juegos Familiares", "Memoria"])
  assert.deepEqual(result.data.product.age_ranges, ["6 - 12", "12 - 120"])
  assert.equal(result.data.product.compare_at_price, null)
  assert.equal(result.data.product.players_min, null)
  assert.equal(result.data.product.tutorial_url, null)
  assert.equal(result.data.product.description, null)
  assert.deepEqual(result.data.media, [{ url: "/images/products/quien-soy.jpg", alt: null }])
})

test("D12: name is required with at most 120 characters", () => {
  assert.ok(errorsFor({ name: "   " }).name)
  assert.ok(errorsFor({ name: "a".repeat(121) }).name)
  assert.deepEqual(errorsFor({ name: "a".repeat(120) }), {})
})

test("D9: price is a whole number of pesos greater than zero", () => {
  for (const price of ["", "0", "-1", "abc", "890.5", "890,50", "890.00", "1e3", "100000000"]) {
    assert.ok(errorsFor({ price }).price, price)
  }
  assert.deepEqual(errorsFor({ price: "1" }), {})
})

test("D9: compare_at_price rejects decimals and commas", () => {
  for (const compareAtPrice of ["990.5", "990,5"]) {
    assert.ok(errorsFor({ compareAtPrice }).compareAtPrice, compareAtPrice)
  }
})

test("D12: compare_at_price is empty or greater than price", () => {
  assert.ok(errorsFor({ compareAtPrice: "890" }).compareAtPrice)
  assert.ok(errorsFor({ compareAtPrice: "800" }).compareAtPrice)
  assert.deepEqual(errorsFor({ compareAtPrice: "990" }), {})
})

test("D12: stock is an integer of zero or more", () => {
  for (const stock of ["", "-1", "1.5", "x"]) assert.ok(errorsFor({ stock }).stock, stock)
})

test("D12: players and duration rules", () => {
  assert.ok(errorsFor({ playersMin: "0" }).playersMin)
  assert.ok(errorsFor({ playersMin: "5", playersMax: "4" }).playersMax)
  assert.deepEqual(errorsFor({ playersMin: "4", playersMax: "4" }), {})
  assert.ok(errorsFor({ durationMinutes: "0" }).durationMinutes)
  assert.ok(errorsFor({ durationMinutes: "1.5" }).durationMinutes)
})

test("E9: tutorial link is normalized or rejected with the exact message", () => {
  const ok = parseProductInput({ ...base, tutorialUrl: "https://youtu.be/ABC123" })
  assert.ok(ok.success)
  assert.equal(ok.data.product.tutorial_url, "https://www.youtube.com/embed/ABC123")
  assert.equal(errorsFor({ tutorialUrl: "https://vimeo.com/1" }).tutorialUrl, "admin.errors.youtube")
  assert.equal(t("admin.errors.youtube"), "Pegá un link de YouTube válido")
})

test("D10: publishing needs a photo and archived products may have none", () => {
  assert.ok(errorsFor({ media: [] }).media)
  assert.deepEqual(errorsFor({ media: [], isActive: false }), {})
})

test("E7: nine photos are rejected", () => {
  const media = Array.from({ length: 9 }, (_, i) => ({ url: `/images/${i}.jpg`, alt: "" }))
  assert.equal(errorsFor({ media }).media, "admin.errors.photoLimit")
})

test("D9: slug format is validated and a UUID is not a slug", () => {
  for (const slug of ["", "Con Mayúsculas", "a--b", "-a", base.id]) {
    assert.ok(errorsFor({ slug }).slug, slug)
  }
})

test("malformed payloads are rejected instead of throwing", () => {
  assert.equal(parseProductInput(null).success, false)
  assert.equal(parseProductInput({ ...base, price: 890 }).success, false)
})

test("D9: duration accepts any whole number of minutes from 1, not only multiples of 5", () => {
  assert.deepEqual(errorsFor({ durationMinutes: "1" }), {})
  assert.deepEqual(errorsFor({ durationMinutes: "32" }), {})
  assert.ok(errorsFor({ durationMinutes: "0" }).durationMinutes)
})
