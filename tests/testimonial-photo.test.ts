import assert from "node:assert/strict"
import { test } from "node:test"
import type { SupabaseClient } from "@supabase/supabase-js"
import { discardPendingPhoto, publishWithPendingPhoto } from "../lib/admin/testimonial-photo.ts"

const id = "6c1f0b7e-2d4a-4f19-9b3e-8a5c2e7d1f40"
const pendingPath = "pending/abc.jpg"

type FakeOptions = {
  pendingPath?: string | null
  readError?: boolean
  copyError?: boolean
  removeError?: boolean
  clearError?: boolean
}

// Cliente falso con solo lo que usa el módulo; registra cada llamada
function fakeSupabase(options: FakeOptions = {}) {
  const calls = { copies: [] as { bucket: string; from: string; to: string; destinationBucket?: string }[], removes: [] as { bucket: string; paths: string[] }[], clears: 0 }
  const path = "pendingPath" in options ? options.pendingPath : pendingPath
  const client = {
    from: (table: string) => {
      assert.equal(table, "testimonial_contacts")
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () =>
              options.readError ? { data: null, error: { code: "X", message: "boom" } } : { data: { pending_photo_path: path }, error: null },
          }),
        }),
        update: (values: unknown) => {
          assert.deepEqual(values, { pending_photo_path: null })
          return {
            eq: async () => {
              calls.clears++
              return { error: options.clearError ? { code: "X", message: "boom" } : null }
            },
          }
        },
      }
    },
    storage: {
      from: (bucket: string) => ({
        copy: async (from: string, to: string, opts?: { destinationBucket?: string }) => {
          calls.copies.push({ bucket, from, to, destinationBucket: opts?.destinationBucket })
          return { error: options.copyError ? { message: "boom" } : null }
        },
        remove: async (paths: string[]) => {
          calls.removes.push({ bucket, paths })
          return { error: options.removeError ? { message: "boom" } : null }
        },
        getPublicUrl: (p: string) => ({ data: { publicUrl: `https://example.supabase.co/storage/v1/object/public/${bucket}/${p}` } }),
      }),
    },
  }
  return { client: client as unknown as SupabaseClient, calls }
}

// Los errores de limpieza se registran con console.error: se silencian para no ensuciar la salida
function quiet<T>(run: () => Promise<T>): Promise<T> {
  const original = console.error
  console.error = () => {}
  return run().finally(() => {
    console.error = original
  })
}

function recorder(result: boolean) {
  const seen: (string | null)[] = []
  return { seen, publish: async (url: string | null) => (seen.push(url), result) }
}

test("publishWithPendingPhoto publishes without copying when a public photo already exists", async () => {
  const { client, calls } = fakeSupabase()
  const { seen, publish } = recorder(true)
  assert.deepEqual(await publishWithPendingPhoto(client, id, "https://x/y.jpg", publish), { ok: true })
  assert.deepEqual(seen, [null])
  assert.equal(calls.copies.length, 0)
})

test("publishWithPendingPhoto publishes without a photo when nothing is pending", async () => {
  const { client, calls } = fakeSupabase({ pendingPath: null })
  const { seen, publish } = recorder(true)
  assert.deepEqual(await publishWithPendingPhoto(client, id, null, publish), { ok: true })
  assert.deepEqual(seen, [null])
  assert.equal(calls.copies.length, 0)
})

test("publishWithPendingPhoto does not publish when the pending photo cannot be read", async () => {
  const { client } = fakeSupabase({ readError: true })
  const { seen, publish } = recorder(true)
  assert.deepEqual(await quiet(() => publishWithPendingPhoto(client, id, null, publish)), { ok: false, photoCopyFailed: true })
  assert.deepEqual(seen, [])
})

test("publishWithPendingPhoto does not publish when the copy fails", async () => {
  const { client, calls } = fakeSupabase({ copyError: true })
  const { seen, publish } = recorder(true)
  assert.deepEqual(await quiet(() => publishWithPendingPhoto(client, id, null, publish)), { ok: false, photoCopyFailed: true })
  assert.deepEqual(seen, [])
  assert.equal(calls.removes.length, 0)
})

test("publishWithPendingPhoto publishes the copied public URL and cleans up the private photo", async () => {
  const { client, calls } = fakeSupabase()
  const { seen, publish } = recorder(true)
  assert.deepEqual(await publishWithPendingPhoto(client, id, null, publish), { ok: true })

  assert.equal(calls.copies.length, 1)
  const [copy] = calls.copies
  assert.equal(copy.bucket, "testimonial-submissions")
  assert.equal(copy.from, pendingPath)
  assert.equal(copy.destinationBucket, "product-images")
  assert.match(copy.to, new RegExp(`^testimonials/${id}/[0-9a-f-]{36}\\.jpg$`))
  assert.deepEqual(seen, [`https://example.supabase.co/storage/v1/object/public/product-images/${copy.to}`])
  assert.equal(calls.clears, 1)
  assert.deepEqual(calls.removes, [{ bucket: "testimonial-submissions", paths: [pendingPath] }])
})

test("publishWithPendingPhoto removes the copy and keeps the pending photo when publishing fails", async () => {
  const { client, calls } = fakeSupabase()
  const { publish } = recorder(false)
  assert.deepEqual(await publishWithPendingPhoto(client, id, null, publish), { ok: false })
  assert.equal(calls.clears, 0)
  assert.deepEqual(calls.removes, [{ bucket: "product-images", paths: [calls.copies[0].to] }])
})

test("publishWithPendingPhoto stays ok when the cleanup fails", async () => {
  const { client, calls } = fakeSupabase({ clearError: true, removeError: true })
  const { publish } = recorder(true)
  assert.deepEqual(await quiet(() => publishWithPendingPhoto(client, id, null, publish)), { ok: true })
  assert.equal(calls.clears, 1)
})

test("discardPendingPhoto clears the reference and removes the private object", async () => {
  const { client, calls } = fakeSupabase()
  await discardPendingPhoto(client, id)
  assert.equal(calls.clears, 1)
  assert.deepEqual(calls.removes, [{ bucket: "testimonial-submissions", paths: [pendingPath] }])
})

test("discardPendingPhoto does nothing when nothing is pending", async () => {
  const { client, calls } = fakeSupabase({ pendingPath: null })
  await discardPendingPhoto(client, id)
  assert.equal(calls.clears, 0)
  assert.equal(calls.removes.length, 0)
})

test("discardPendingPhoto keeps the object when the reference cannot be cleared", async () => {
  const { client, calls } = fakeSupabase({ clearError: true })
  await quiet(() => discardPendingPhoto(client, id))
  assert.equal(calls.removes.length, 0)
})

test("discardPendingPhoto never throws on read or remove failures", async () => {
  await quiet(() => discardPendingPhoto(fakeSupabase({ readError: true }).client, id))
  await quiet(() => discardPendingPhoto(fakeSupabase({ removeError: true }).client, id))
})
