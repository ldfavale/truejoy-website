import assert from "node:assert/strict"
import { test } from "node:test"
import { getSafeRedirect } from "../lib/auth-redirect.ts"

test("getSafeRedirect keeps internal paths with query and hash", () => {
  assert.equal(getSafeRedirect("/admin"), "/admin")
  assert.equal(getSafeRedirect("/perfil"), "/perfil")
  assert.equal(getSafeRedirect("/catalogo?q=uno#top"), "/catalogo?q=uno#top")
})

test("getSafeRedirect falls back to home when next is missing", () => {
  assert.equal(getSafeRedirect(null), "/")
  assert.equal(getSafeRedirect(undefined), "/")
  assert.equal(getSafeRedirect(""), "/")
})

test("getSafeRedirect rejects external and protocol-relative targets", () => {
  assert.equal(getSafeRedirect("https://evil.com"), "/")
  assert.equal(getSafeRedirect("//evil.com"), "/")
  assert.equal(getSafeRedirect("/\\evil.com"), "/")
  assert.equal(getSafeRedirect("javascript:alert(1)"), "/")
  assert.equal(getSafeRedirect("admin"), "/")
})

test("getSafeRedirect rejects targets hidden behind characters the URL parser strips", () => {
  assert.equal(getSafeRedirect("/\t/evil.com"), "/")
  assert.equal(getSafeRedirect("/\n/evil.com"), "/")
  assert.equal(getSafeRedirect("/\r/evil.com"), "/")
  assert.equal(getSafeRedirect("/\t\\evil.com"), "/")
  assert.equal(getSafeRedirect(" //evil.com"), "/")
})

test("getSafeRedirect keeps encoded slashes as a same-origin path", () => {
  assert.equal(getSafeRedirect("/%2F%2Fevil.com"), "/%2F%2Fevil.com")
})

test("getSafeRedirect does not send the user back to auth pages", () => {
  assert.equal(getSafeRedirect("/login"), "/")
  assert.equal(getSafeRedirect("/login?next=/admin"), "/")
  assert.equal(getSafeRedirect("/register"), "/")
})
