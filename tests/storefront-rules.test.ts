import assert from "node:assert/strict"
import { test } from "node:test"
import {
  HOME_PRODUCTS_QUERY,
  homeProductsApiPath,
  isNavLinkActive,
  scrollsInPage,
} from "../lib/storefront-rules.ts"

test("E1: the catalog link is active only on /productos", () => {
  assert.equal(isNavLinkActive("/productos", "/productos"), true)
  assert.equal(isNavLinkActive("/productos", "/"), false)
  assert.equal(isNavLinkActive("/productos", "/productos/quien-soy"), false)
})

test("E1: section links are never marked active", () => {
  assert.equal(isNavLinkActive("/#contacto", "/"), false)
})

test("E1: only home section links scroll in place; the catalog navigates", () => {
  assert.equal(scrollsInPage("/productos", "/"), false)
  assert.equal(scrollsInPage("/#contacto", "/"), true)
  assert.equal(scrollsInPage("/#contacto", "/productos"), false)
})

test("E2-E4: the home asks for at most 4 featured products", () => {
  assert.deepEqual(HOME_PRODUCTS_QUERY, { limit: 4, sort: "featured-newest", featured: true })
})

test("E2-E4: the client refetch follows the same featured-only rule", () => {
  assert.equal(homeProductsApiPath(), "/api/products?limit=4&sort=featured-newest&featured=true")
})
