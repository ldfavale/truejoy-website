import assert from "node:assert/strict"
import { test } from "node:test"
import { clampView, hoverOrigin, MAX_SCALE, zoomAt } from "../lib/zoom.ts"

const size = { width: 400, height: 400 }

test("E13: hover origin follows the cursor and stays inside the image", () => {
  const rect = { left: 100, top: 50, width: 400, height: 400 }
  assert.equal(hoverOrigin(rect, 200, 250), "25% 50%")
  assert.equal(hoverOrigin(rect, 0, 999), "0% 100%")
})

test("D6: scale stays within bounds and unzoomed views are centered", () => {
  assert.deepEqual(zoomAt({ scale: 1, x: 0, y: 0 }, 0.5, { x: 100, y: 0 }, size), { scale: 1, x: 0, y: 0 })
  assert.equal(zoomAt({ scale: 1, x: 0, y: 0 }, 99, { x: 0, y: 0 }, size).scale, MAX_SCALE)
})

test("D6: zooming keeps the point under the pointer in place", () => {
  assert.deepEqual(zoomAt({ scale: 1, x: 0, y: 0 }, 2, { x: 100, y: -50 }, size), { scale: 2, x: -100, y: 50 })
})

test("D6: panning cannot drag the image out of the viewport", () => {
  assert.deepEqual(clampView({ scale: 2, x: 999, y: -999 }, size), { scale: 2, x: 200, y: -200 })
})
