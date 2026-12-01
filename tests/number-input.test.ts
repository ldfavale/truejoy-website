import assert from "node:assert/strict"
import { test } from "node:test"
import { clampSteppedValue } from "../lib/admin/number-input-rules.ts"

// Con min="0" las flechas van en múltiplos de 5; el 0 que pueden producir sube al mínimo
test("D9: stepping below the minimum stops at the minimum", () => {
  assert.equal(clampSteppedValue("0", 1, true), "1")
  assert.equal(clampSteppedValue("5", 1, true), "5")
})

test("D9: typed text is never rewritten", () => {
  assert.equal(clampSteppedValue("0", 1, false), "0")
  assert.equal(clampSteppedValue("", 1, true), "")
})
