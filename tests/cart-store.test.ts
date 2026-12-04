import assert from "node:assert/strict"
import { test } from "node:test"
import { parseStoredCart } from "../lib/cart-rules.ts"
import { CART_STORAGE_KEY, getServerSnapshot, getSnapshot, subscribe, writeCart } from "../lib/cart-store.ts"
import type { Product } from "../lib/types.ts"

// localStorage y window mínimos para correr el store fuera del navegador
const data = new Map<string, string>()
const g = globalThis as Record<string, unknown>
g.localStorage = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => void data.set(key, value),
}
g.window = { addEventListener() {}, removeEventListener() {} }

const line = { product: { id: "p1" } as Product, quantity: 2 }

test("edge: corrupt or malformed stored carts read as empty", () => {
  assert.deepEqual(parseStoredCart(null), [])
  assert.deepEqual(parseStoredCart("{not json"), [])
  assert.deepEqual(parseStoredCart('{"a":1}'), [])
  assert.deepEqual(parseStoredCart('[{"product":{"id":"p1"},"quantity":0}]'), [])
  assert.deepEqual(parseStoredCart(JSON.stringify([line])), [line])
})

test("the server snapshot is a stable empty cart, so hydration matches", () => {
  assert.equal(getServerSnapshot(), getServerSnapshot())
  assert.deepEqual(getServerSnapshot(), [])
})

test("getSnapshot returns the same reference until the cart changes", () => {
  assert.equal(getSnapshot(), getSnapshot())
  writeCart([line])
  const first = getSnapshot()
  assert.equal(first, getSnapshot())
  assert.deepEqual(first, [line])
})

test("writeCart persists to storage and notifies subscribers", () => {
  let calls = 0
  const unsubscribe = subscribe(() => calls++)
  writeCart([])
  assert.equal(calls, 1)
  assert.equal(data.get(CART_STORAGE_KEY), "[]")
  unsubscribe()
  writeCart([line])
  assert.equal(calls, 1)
})

test("a cart already in storage is read by the store (reload)", () => {
  data.set(CART_STORAGE_KEY, JSON.stringify([line]))
  assert.deepEqual(getSnapshot(), [line])
})
