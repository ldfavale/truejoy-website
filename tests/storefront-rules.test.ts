import assert from "node:assert/strict"
import { test } from "node:test"
import {
  HOME_PRODUCTS_QUERY,
  pickTutorialProducts,
  pickActiveCard,
  homeProductsApiPath,
  isNavLinkActive,
  scrollsInPage,
  scrollTopBehavior,
  shouldShowScrollTop,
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

test("E6: scroll-to-top shows only after scrolling more than one viewport", () => {
  assert.equal(shouldShowScrollTop(0, 800), false)
  assert.equal(shouldShowScrollTop(800, 800), false)
  assert.equal(shouldShowScrollTop(801, 800), true)
})

test("edge: reduced motion makes the scroll-to-top jump instantly", () => {
  assert.equal(scrollTopBehavior(true), "instant")
  assert.equal(scrollTopBehavior(false), "smooth")
})

const game = (id: string, tutorial_url: string | null) => ({ id, tutorial_url })

test("tutorials: games with a video go first and keep their order", () => {
  const picked = pickTutorialProducts([game("a", null), game("b", "v"), game("c", null), game("d", "v")])
  assert.deepEqual(picked.map((p) => p.id), ["b", "d", "a", "c"])
})

test("tutorials: priority applies before the limit of 4", () => {
  const picked = pickTutorialProducts([
    game("a", null), game("b", null), game("c", null), game("d", null), game("e", "v"),
  ])
  assert.deepEqual(picked.map((p) => p.id), ["e", "a", "b", "c"])
})

test("preview: the visible card closest to the middle of the screen plays", () => {
  const cards = [{ top: -100, bottom: 300 }, { top: 330, bottom: 730 }, { top: 760, bottom: 1160 }]
  assert.equal(pickActiveCard(cards, 800), 1)
})

test("preview: nothing plays while no card is at least half visible", () => {
  assert.equal(pickActiveCard([{ top: 700, bottom: 1100 }, { top: -300, bottom: 100 }], 800), null)
  assert.equal(pickActiveCard([{ top: 0, bottom: 0 }], 800), null)
})

test("preview: cards side by side play one at a time", () => {
  assert.equal(pickActiveCard([{ top: 200, bottom: 600 }, { top: 200, bottom: 600 }], 800), 0)
})
