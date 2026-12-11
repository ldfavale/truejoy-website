import assert from "node:assert/strict"
import { test } from "node:test"
import { collectTags, formatAgeRanges, normalizeTags, toggleTag, toPgArrayLiteral } from "../lib/product-tags.ts"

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

test("formatAgeRanges merges consecutive ranges into one label", () => {
  assert.equal(formatAgeRanges(["6 - 8", "8 - 10", "10+", "16+", "18+"]), "6+")
  assert.equal(formatAgeRanges(["6 - 8", "4 - 6"]), "4 - 8")
  assert.equal(formatAgeRanges(["4 - 6"]), "4 - 6")
  assert.equal(formatAgeRanges(["18+"]), "18+")
  assert.equal(formatAgeRanges(["2 - 4", "10+", "16+", "18+"]), "2 - 4, 10+")
})

test("formatAgeRanges keeps a value outside the list as it is stored", () => {
  assert.equal(formatAgeRanges(["12 - 120"]), "12 - 120")
})
