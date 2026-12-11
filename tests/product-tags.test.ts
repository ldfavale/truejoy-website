import assert from "node:assert/strict"
import { test } from "node:test"
import { collectTags, normalizeTags, toggleTag, toPgArrayLiteral } from "../lib/product-tags.ts"

test("normalizeTags trims, drops empties and the 'Todos' placeholder, and dedupes", () => {
  assert.deepEqual(normalizeTags([" Memoria ", "", "Todos", "Memoria", "Dinámicas"]), ["Memoria", "Dinámicas"])
})

test("collectTags returns every value of every product once, sorted", () => {
  assert.deepEqual(collectTags([["Memoria", "Dinámicas"], ["Memoria"], null, undefined]), ["Dinámicas", "Memoria"])
})

test("toggleTag adds a missing value and removes a selected one", () => {
  assert.deepEqual(toggleTag(["a"], "b"), ["a", "b"])
  assert.deepEqual(toggleTag(["a", "b"], "a"), ["b"])
})

test("toPgArrayLiteral quotes values so commas, braces and quotes stay inside one element", () => {
  assert.equal(toPgArrayLiteral(["6 - 12", 'a,"b}\\']), '{"6 - 12","a,\\"b}\\\\"}')
})
