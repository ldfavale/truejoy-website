import assert from "node:assert/strict"
import { test } from "node:test"
import {
  adminListHref,
  buildQuickUpdate,
  canTogglePublished,
  parseAdminStatus,
  parseNameDraft,
  parseQuickPatch,
  parseStockDraft,
  statusFilter,
} from "../lib/admin/list-rules.ts"
import { t } from "./translate.ts"
import { parseProductInput } from "../lib/product-schema.ts"
import type { ProductWithMedia } from "../lib/types.ts"

const row: ProductWithMedia = {
  id: "3f2b8c1e-9a4d-4c7b-8e21-5d6f7a8b9c0d",
  name: "Quién Soy",
  slug: "quien-soy",
  description: "**Divertido**\n\n- uno",
  price: 890,
  image_url: "/images/products/quien-soy.jpg",
  tutorial_url: "https://www.youtube.com/embed/ABC123",
  stock: 3,
  categories: ["Juegos Familiares", "Memoria"],
  age_ranges: ["6 - 12"],
  created_at: "2026-01-01T00:00:00Z",
  is_active: false,
  players_min: 2,
  players_max: 8,
  duration_minutes: 30,
  compare_at_price: 990,
  sku: "QS-1",
  contents: "60 cartas",
  featured: false,
  updated_at: "2026-01-02T00:00:00.123456+00:00",
  media: [
    { id: "m2", product_id: "p", type: "image", url: "/images/b.jpg", alt: null, position: 1 },
    { id: "m1", product_id: "p", type: "image", url: "/images/a.jpg", alt: "Caja", position: 0 },
  ],
} as ProductWithMedia

test("E11: the status filter comes from ?estado= and unknown values mean all", () => {
  assert.equal(parseAdminStatus("destacados"), "destacados")
  assert.equal(parseAdminStatus("publicados"), "publicados")
  assert.equal(parseAdminStatus("archivados"), "archivados")
  for (const value of [undefined, "", "otro", ["destacados", "archivados"]]) {
    assert.equal(parseAdminStatus(value), "todos")
  }
})

test("D7: each status maps to one column filter", () => {
  assert.equal(statusFilter("todos"), null)
  assert.deepEqual(statusFilter("publicados"), ["is_active", true])
  assert.deepEqual(statusFilter("archivados"), ["is_active", false])
  assert.deepEqual(statusFilter("destacados"), ["featured", true])
})

test("D7: filter links keep the search and omit defaults", () => {
  assert.equal(adminListHref("ju", "destacados"), "/admin/productos?q=ju&estado=destacados")
  assert.equal(adminListHref("", "archivados"), "/admin/productos?estado=archivados")
  assert.equal(adminListHref("ju", "todos"), "/admin/productos?q=ju")
  assert.equal(adminListHref("", "todos"), "/admin/productos")
  assert.equal(adminListHref("a&b", "todos"), "/admin/productos?q=a%26b")
})

test("E6: an archived product without photos cannot be published", () => {
  assert.equal(canTogglePublished({ is_active: false, image_url: null }), false)
  assert.equal(canTogglePublished({ is_active: false, image_url: "  " }), false)
  assert.equal(canTogglePublished({ is_active: false, image_url: "/images/a.jpg" }), true)
})

test("E6: a published product can always be archived", () => {
  assert.equal(canTogglePublished({ is_active: true, image_url: null }), true)
})

test("E9: a new whole stock is saved; the same value is not", () => {
  assert.deepEqual(parseStockDraft("7", 3), { kind: "save", stock: 7 })
  assert.deepEqual(parseStockDraft("0", 3), { kind: "save", stock: 0 })
  assert.deepEqual(parseStockDraft("3", 3), { kind: "unchanged" })
})

test("E10: negative, decimal, empty or unreadable stock is invalid", () => {
  for (const draft of ["-1", "2.5", "2,5", "", " ", "1e3", "9999999999"]) {
    assert.deepEqual(parseStockDraft(draft, 3), { kind: "invalid" }, draft)
  }
  // El input numérico entrega "" cuando no puede leer lo escrito
  assert.deepEqual(parseStockDraft("3", 3, true), { kind: "invalid" })
})

test("quick patches accept only one known field with a valid value", () => {
  assert.deepEqual(parseQuickPatch({ field: "stock", value: 7 }), { field: "stock", value: 7 })
  assert.deepEqual(parseQuickPatch({ field: "featured", value: true }), { field: "featured", value: true })
  for (const patch of [
    { field: "stock", value: -1 },
    { field: "stock", value: 2.5 },
    { field: "stock", value: "7" },
    { field: "price", value: 1 },
    { field: "is_active", value: "true" },
    null,
  ]) {
    assert.equal(parseQuickPatch(patch), null, JSON.stringify(patch))
  }
})

test("E7: a quick update changes one column and keeps everything else", () => {
  const { product, media } = buildQuickUpdate(row, { field: "is_active", value: true })
  assert.equal(product.is_active, true)
  assert.equal(product.stock, 3)
  assert.equal(product.description, row.description)
  assert.equal(product.compare_at_price, 990)
  assert.deepEqual(media, [
    { url: "/images/a.jpg", alt: "Caja" },
    { url: "/images/b.jpg", alt: null },
  ])
})

test("a quick update sends every column the full form sends to save_product", () => {
  const form = parseProductInput({
    id: row.id, name: "a", slug: "a", description: "", price: "1", compareAtPrice: "", stock: "0",
    categories: [], ageRanges: [], playersMin: "", playersMax: "", durationMinutes: "", sku: "",
    contents: "", tutorialUrl: "", isActive: false, featured: false, media: [],
  })
  assert.ok(form.success)
  assert.deepEqual(
    Object.keys(buildQuickUpdate(row, { field: "stock", value: 1 }).product).sort(),
    Object.keys(form.data.product).sort(),
  )
})

test("a product without media rows keeps its main image", () => {
  const { media } = buildQuickUpdate({ ...row, media: [] }, { field: "featured", value: true })
  assert.deepEqual(media, [{ url: "/images/products/quien-soy.jpg", alt: null }])
})

test("a renamed product is saved trimmed; the same name is not", () => {
  assert.deepEqual(parseNameDraft("  Quién Sos  ", "Quién Soy"), { kind: "save", name: "Quién Sos" })
  assert.deepEqual(parseNameDraft(" Quién Soy ", "Quién Soy"), { kind: "unchanged" })
  assert.deepEqual(parseNameDraft("a".repeat(120), "x"), { kind: "save", name: "a".repeat(120) })
})

test("an empty or too long name is rejected with the form message", () => {
  for (const draft of ["", "   "]) {
    assert.deepEqual(parseNameDraft(draft, "x"), { kind: "invalid", message: "admin.errors.nameRequired" })
  }
  // E2: la interfaz traduce la clave al texto de siempre
  assert.equal(t("admin.errors.nameRequired"), "Ingresá un nombre")
  assert.deepEqual(parseNameDraft("a".repeat(121), "x"), {
    kind: "invalid",
    message: "admin.errors.nameTooLong",
  })
  assert.equal(t("admin.errors.nameTooLong"), "El nombre puede tener hasta 120 caracteres")
})

test("a name quick patch is trimmed, validated and keeps the slug", () => {
  const patch = parseQuickPatch({ field: "name", value: " Quién Sos " })
  assert.deepEqual(patch, { field: "name", value: "Quién Sos" })
  for (const value of ["", "  ", "a".repeat(121), 7]) {
    assert.equal(parseQuickPatch({ field: "name", value }), null, String(value))
  }
  const { product } = buildQuickUpdate(row, patch!)
  assert.equal(product.name, "Quién Sos")
  assert.equal(product.slug, "quien-soy")
})
