import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildStoragePath,
  getAdminRedirect,
  isAllowedMediaUrl,
  isUuid,
  normalizeYouTubeUrl,
  photoAlt,
  slugify,
  storagePathFromUrl,
  validatePhotoFile,
} from "../lib/product-rules.ts"

const SUPABASE = "https://abc.supabase.co"
const ID = "3f2b8c1e-9a4d-4c7b-8e21-5d6f7a8b9c0d"
const PUBLIC = `${SUPABASE}/storage/v1/object/public/product-images/products/${ID}`
const MB = 1024 * 1024
const jpg = (size: number) => ({ type: "image/jpeg", size })

test("E3: slug strips accents and punctuation", () => {
  assert.equal(slugify("¿Quién Soy? - Edición Personas de la Biblia"), "quien-soy-edicion-personas-de-la-biblia")
})

test("edge: slug maps ñ to n and strips ¡!", () => {
  assert.equal(slugify("  ¡El Año del Niño!  "), "el-ano-del-nino")
  assert.equal(slugify("¿?¡!"), "")
})

test("E5: image over 5 MB is rejected, exactly 5 MB is accepted", () => {
  assert.equal(validatePhotoFile(jpg(5 * MB + 1), 0), "La imagen supera los 5 MB")
  assert.equal(validatePhotoFile(jpg(5 * MB), 0), null)
})

test("E6: GIF is rejected, JPG, PNG and WebP are accepted", () => {
  assert.equal(validatePhotoFile({ type: "image/gif", size: 10 }, 0), "Formato no soportado. Usá JPG, PNG o WebP")
  for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    assert.equal(validatePhotoFile({ type, size: 10 }, 0), null)
  }
})

test("E7: a ninth photo is rejected, the eighth is accepted", () => {
  assert.equal(validatePhotoFile(jpg(10), 8), "Máximo 8 fotos por producto")
  assert.equal(validatePhotoFile(jpg(10), 7), null)
})

test("E9: YouTube links are stored as embed URLs", () => {
  const embed = "https://www.youtube.com/embed/ABC123"
  for (const input of [
    "https://youtu.be/ABC123",
    "https://youtu.be/ABC123?si=xyz",
    "https://www.youtube.com/watch?v=ABC123&t=10s",
    "https://youtube.com/shorts/ABC123",
    "https://m.youtube.com/watch?v=ABC123",
    "youtu.be/ABC123",
    embed,
  ]) {
    assert.equal(normalizeYouTubeUrl(input), embed, input)
  }
})

test("E9: non-YouTube or malformed links are rejected", () => {
  for (const input of [
    "https://vimeo.com/1",
    "https://youtube.com.evil.com/watch?v=ABC123",
    "https://evil.com/youtu.be/ABC123",
    "https://www.youtube.com/watch",
    "https://youtu.be/",
    "https://youtu.be/<script>",
    "javascript:alert(1)",
    "not a url",
  ]) {
    assert.equal(normalizeYouTubeUrl(input), null, input)
  }
})

test("E1: anonymous visitor on /admin goes to /login", () => {
  assert.equal(getAdminRedirect("/admin/productos", null), "/login")
  assert.equal(getAdminRedirect("/admin", null), "/login")
})

test("E2: non-admin on /admin goes home and user_metadata grants nothing", () => {
  assert.equal(getAdminRedirect("/admin/productos", { app_metadata: {} }), "/")
  const spoofed = { app_metadata: {}, user_metadata: { role: "admin" } }
  assert.equal(getAdminRedirect("/admin/productos", spoofed), "/")
})

test("admin passes and non-admin routes are untouched", () => {
  assert.equal(getAdminRedirect("/admin/productos", { app_metadata: { role: "admin" } }), null)
  assert.equal(getAdminRedirect("/productos", null), null)
  assert.equal(getAdminRedirect("/administracion", null), null)
})

test("isUuid separates old links from slugs", () => {
  assert.equal(isUuid(ID), true)
  assert.equal(isUuid("quien-soy"), false)
})

test("D14: storage path convention", () => {
  assert.equal(buildStoragePath(ID, "file-id", "image/jpeg"), `products/${ID}/file-id.jpg`)
  assert.equal(buildStoragePath(ID, "file-id", "image/webp"), `products/${ID}/file-id.webp`)
})

test("E15: only bucket URLs map to a Storage file", () => {
  assert.equal(storagePathFromUrl(`${PUBLIC}/a.png`, SUPABASE), `products/${ID}/a.png`)
  assert.equal(storagePathFromUrl("/images/products/quien-soy.jpg", SUPABASE), null)
  assert.equal(storagePathFromUrl("https://other.com/storage/v1/object/public/product-images/x.png", SUPABASE), null)
})

test("media URLs must belong to the product folder or the bundled images", () => {
  assert.equal(isAllowedMediaUrl(`${PUBLIC}/a.png`, ID, SUPABASE), true)
  assert.equal(isAllowedMediaUrl("/images/products/quien-soy.jpg", ID, SUPABASE), true)
  assert.equal(isAllowedMediaUrl(`${PUBLIC}/a.png`, "00000000-0000-4000-8000-000000000000", SUPABASE), false)
  assert.equal(isAllowedMediaUrl(`${PUBLIC}/../x.png`, ID, SUPABASE), false)
  assert.equal(isAllowedMediaUrl("https://evil.com/a.png", ID, SUPABASE), false)
  assert.equal(isAllowedMediaUrl("//evil.com/images/a.png", ID, SUPABASE), false)
})

test("D19: alt falls back to the product name and position", () => {
  assert.equal(photoAlt("Quién Soy", 1, 4, null), "Quién Soy - foto 2 de 4")
  assert.equal(photoAlt("Quién Soy", 0, 4, "  "), "Quién Soy - foto 1 de 4")
  assert.equal(photoAlt("Quién Soy", 0, 4, "Caja del juego"), "Caja del juego")
})
