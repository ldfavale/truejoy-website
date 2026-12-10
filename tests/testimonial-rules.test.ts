import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildTestimonialPhotoPath,
  carouselWindow,
  isAllowedTestimonialImage,
  parseTestimonialInput,
  quoteParagraphs,
} from "../lib/testimonial-rules.ts"
import { t } from "./translate.ts"

const id = "6c1f0b7e-2d4a-4f19-9b3e-8a5c2e7d1f40"
const supabaseUrl = "https://example.supabase.co"
const base = `${supabaseUrl}/storage/v1/object/public/product-images`
const valid = { id, author: " Ana ", quote: " Hola\r\n\r\nChau ", imageUrl: "/images/a.jpg", isActive: true }

test("carouselWindow centers the selected one in an odd window of up to five", () => {
  for (const [count, size] of [[3, 3], [4, 3], [5, 5], [6, 5], [9, 5]]) {
    for (let active = 0; active < count; active++) {
      const items = carouselWindow(count, active)
      assert.equal(items.length, size)
      assert.equal(items[(size - 1) / 2].index, active)
      assert.equal(new Set(items.map((item) => item.index)).size, size)
    }
  }
})

test("carouselWindow keeps only the neighbours on phones", () => {
  assert.deepEqual(
    carouselWindow(5, 0).map((item) => item.wideOnly),
    [true, false, false, false, true],
  )
})

test("carouselWindow keeps the order with fewer than three", () => {
  const indexes = (count: number, active: number) => carouselWindow(count, active).map((item) => item.index)
  assert.deepEqual(indexes(0, 0), [])
  assert.deepEqual(indexes(1, 0), [0])
  assert.deepEqual(indexes(2, 1), [0, 1])
})

test("quoteParagraphs splits on blank lines", () => {
  assert.deepEqual(quoteParagraphs("uno\n\n dos \n \ntres"), ["uno", "dos", "tres"])
  assert.deepEqual(quoteParagraphs("uno\nsigue"), ["uno\nsigue"])
})

test("parseTestimonialInput normalizes text and line endings", () => {
  const parsed = parseTestimonialInput(valid)
  assert.ok(parsed.success)
  assert.equal(parsed.data.author, "Ana")
  assert.equal(parsed.data.quote, "Hola\n\nChau")
})

test("parseTestimonialInput reports each missing field", () => {
  const parsed = parseTestimonialInput({ ...valid, author: " ", quote: " ", imageUrl: "" })
  assert.ok(!parsed.success)
  assert.equal(t(parsed.errors.author!), "Escribe un nombre")
  assert.equal(t(parsed.errors.quote!), "Escribe el testimonio")
  assert.equal(t(parsed.errors.imageUrl!), "Agrega una foto")
})

test("parseTestimonialInput rejects long texts and a bad id", () => {
  const parsed = parseTestimonialInput({ ...valid, id: "x", author: "a".repeat(121), quote: "a".repeat(1501) })
  assert.ok(!parsed.success)
  assert.deepEqual(Object.keys(parsed.errors).sort(), ["author", "id", "quote"])
})

test("isAllowedTestimonialImage only accepts repo images and the testimonial folder", () => {
  const path = buildTestimonialPhotoPath(id, "abc", "jpg")
  assert.ok(isAllowedTestimonialImage(`${base}/${path}`, id, supabaseUrl))
  assert.ok(isAllowedTestimonialImage("/images/gerardo-yasmir.jpg", id, supabaseUrl))
  assert.ok(!isAllowedTestimonialImage(`${base}/products/${id}/abc.jpg`, id, supabaseUrl))
  assert.ok(!isAllowedTestimonialImage(`${base}/testimonials/other/abc.jpg`, id, supabaseUrl))
  assert.ok(!isAllowedTestimonialImage(`${base}/testimonials/${id}/../x.jpg`, id, supabaseUrl))
  assert.ok(!isAllowedTestimonialImage("https://evil.example/a.jpg", id, supabaseUrl))
})
