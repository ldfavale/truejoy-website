import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildTestimonialPhotoPath,
  carouselItems,
  isAllowedTestimonialImage,
  parseTestimonialInput,
  pendingPhotoAction,
  parseTestimonialSort,
  quoteParagraphs,
  testimonialInitials,
} from "../lib/testimonial-rules.ts"
import { t } from "./translate.ts"

const id = "6c1f0b7e-2d4a-4f19-9b3e-8a5c2e7d1f40"
const supabaseUrl = "https://example.supabase.co"
const base = `${supabaseUrl}/storage/v1/object/public/product-images`
const valid = { id, author: " Ana ", quote: " Hola\r\n\r\nChau ", imageUrl: "/images/a.jpg", isActive: true, keepPendingPhoto: false }

test("carouselItems centers the selected one in an odd row of up to five", () => {
  for (const [count, size] of [[3, 3], [4, 3], [5, 5], [6, 5], [9, 5]]) {
    for (let active = 0; active < count; active++) {
      const visible = carouselItems(count, active).filter((item) => item.visibility !== "none")
      assert.equal(visible.length, size)
      assert.equal(visible[(size - 1) / 2].index, active)
    }
  }
})

test("carouselItems always returns every testimonial so none mounts late", () => {
  for (const count of [0, 1, 2, 4, 9]) {
    const indexes = carouselItems(count, 0).map((item) => item.index)
    assert.deepEqual(indexes.sort((a, b) => a - b), Array.from({ length: count }, (_, index) => index))
  }
})

test("carouselItems keeps only the neighbours on phones", () => {
  assert.deepEqual(
    carouselItems(6, 0).map((item) => item.visibility),
    ["wide", "all", "all", "all", "wide", "none"],
  )
})

test("carouselItems keeps the order with fewer than three", () => {
  assert.deepEqual(carouselItems(2, 1).map((item) => item.index), [0, 1])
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
  const parsed = parseTestimonialInput({ ...valid, author: " ", quote: " " })
  assert.ok(!parsed.success)
  assert.equal(t(parsed.errors.author!), "Escribe un nombre")
  assert.equal(t(parsed.errors.quote!), "Escribe el testimonio")
})

test("parseTestimonialInput treats the photo as optional", () => {
  for (const imageUrl of ["", "  ", null, undefined]) {
    const parsed = parseTestimonialInput({ ...valid, imageUrl })
    assert.ok(parsed.success)
    assert.equal(parsed.data.imageUrl, null)
  }
})

test("parseTestimonialSort defaults to newest first and ignores invalid values", () => {
  assert.deepEqual(parseTestimonialSort({}), { sort: "date", dir: "desc" })
  assert.deepEqual(parseTestimonialSort({ sort: "status", dir: "asc" }), { sort: "status", dir: "asc" })
  assert.deepEqual(parseTestimonialSort({ sort: "consent", dir: "desc" }), { sort: "consent", dir: "desc" })
  assert.deepEqual(parseTestimonialSort({ sort: "author; drop", dir: "sideways" }), { sort: "date", dir: "desc" })
  assert.deepEqual(parseTestimonialSort({ sort: ["status", "date"], dir: ["asc"] }), { sort: "status", dir: "asc" })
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

test("testimonialInitials takes up to two letters from the first words", () => {
  assert.equal(testimonialInitials("Ana Pérez"), "AP")
  assert.equal(testimonialInitials("  gerardo y yasmir "), "GY")
  assert.equal(testimonialInitials("Ana"), "A")
  assert.equal(testimonialInitials("Ana María de la Cruz"), "AM")
  assert.equal(testimonialInitials("   "), "")
})

test("parseTestimonialInput requires an explicit keepPendingPhoto boolean", () => {
  const without: Partial<typeof valid> = { ...valid }
  delete without.keepPendingPhoto
  assert.equal(parseTestimonialInput(without).success, false)
  assert.equal(parseTestimonialInput({ ...valid, keepPendingPhoto: "yes" }).success, false)
  assert.equal(parseTestimonialInput({ ...valid, keepPendingPhoto: true }).success, true)
})

test("pendingPhotoAction promotes only a kept photo on a published testimonial without a public photo", () => {
  assert.equal(pendingPhotoAction({ keepPendingPhoto: true, imageUrl: null, isActive: true }), "promote")
})

test("pendingPhotoAction leaves the photo alone while the testimonial stays hidden", () => {
  assert.equal(pendingPhotoAction({ keepPendingPhoto: true, imageUrl: null, isActive: false }), "keep")
})

test("pendingPhotoAction discards a rejected photo, published or not", () => {
  assert.equal(pendingPhotoAction({ keepPendingPhoto: false, imageUrl: null, isActive: true }), "discard")
  assert.equal(pendingPhotoAction({ keepPendingPhoto: false, imageUrl: null, isActive: false }), "discard")
})

test("pendingPhotoAction discards the photo when a public one was uploaded instead", () => {
  assert.equal(pendingPhotoAction({ keepPendingPhoto: true, imageUrl: "https://x/y.jpg", isActive: true }), "discard")
  assert.equal(pendingPhotoAction({ keepPendingPhoto: true, imageUrl: "https://x/y.jpg", isActive: false }), "discard")
})
