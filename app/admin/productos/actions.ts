"use server"

import { revalidatePath } from "next/cache"
import { buildQuickUpdate, parseQuickPatch, type QuickPatch } from "@/lib/admin/list-rules"
import { adminError, type AdminErrorKey } from "@/lib/i18n/keys"
import { isAdmin, isAllowedMediaUrl, isUuid, PRODUCT_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/product-rules"
import { parseProductInput, type ProductErrors, type ProductFormInput } from "@/lib/product-schema"
import { getAdminProduct } from "@/lib/products-query"
import { createClient } from "@/lib/supabase/server"

export type SaveProductResult =
  | { ok: true; id: string; updatedAt: string; tutorialUrl: string | null }
  | { ok: false; message?: AdminErrorKey; errors?: ProductErrors }

interface SavedRow {
  id: string
  slug: string
  previous_slug: string | null
  updated_at: string
  removed_urls: string[]
}

function toFailure(error: { code?: string; message: string }): SaveProductResult {
  if (error.code === "23505") {
    if (error.message.includes("products_slug_key")) {
      return { ok: false, errors: { slug: adminError("duplicateSlug") } }
    }
    if (error.message.includes("products_pkey")) return { ok: false, message: adminError("alreadyCreated") }
  }
  if (error.message.includes("stale_product")) return { ok: false, message: adminError("stale") }
  if (error.message.includes("product_not_found")) return { ok: false, message: adminError("notFound") }
  if (error.code === "42501") return { ok: false, message: adminError("notAuthorized") }

  console.error("save_product falló:", error.code, error.message)
  return { ok: false, message: adminError("saveFailed") }
}

function revalidateProduct(saved: Pick<SavedRow, "slug" | "previous_slug">) {
  revalidatePath("/")
  revalidatePath("/productos")
  revalidatePath(`/productos/${saved.slug}`)
  if (saved.previous_slug && saved.previous_slug !== saved.slug) {
    revalidatePath(`/productos/${saved.previous_slug}`)
  }
  revalidatePath("/admin/productos")
}

/** expectedUpdatedAt null = alta. */
export async function saveProduct(
  input: ProductFormInput,
  expectedUpdatedAt: string | null,
): Promise<SaveProductResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!isAdmin(user)) return { ok: false, message: adminError("notAuthorized") }

  const parsed = parseProductInput(input)
  if (!parsed.success) return { ok: false, errors: parsed.errors, message: parsed.message }
  const { product, media } = parsed.data

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (!media.every((photo) => isAllowedMediaUrl(photo.url, product.id, supabaseUrl))) {
    return { ok: false, errors: { media: adminError("photoInvalidUrl") } }
  }
  if (expectedUpdatedAt !== null && typeof expectedUpdatedAt !== "string") {
    return { ok: false, message: adminError("invalidData") }
  }

  const { data, error } = await supabase.rpc("save_product", {
    p_product: product,
    p_media: media,
    p_expected_updated_at: expectedUpdatedAt,
  })
  if (error) return toFailure(error)
  const saved = data as SavedRow

  // Los archivos se borran recién después de guardar: si el guardado falla, no se pierde nada
  const removedPaths = saved.removed_urls
    .map((url) => storagePathFromUrl(url, supabaseUrl))
    .filter((path): path is string => path !== null && path.startsWith(`products/${saved.id}/`))
  if (removedPaths.length > 0) {
    const { data: removed, error: removeError } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove(removedPaths)
    // El producto ya quedó guardado: un archivo sin borrar es un huérfano más
    if (removeError || (removed?.length ?? 0) < removedPaths.length) {
      console.error("No se pudieron borrar archivos de Storage:", removedPaths, removeError?.message)
    }
  }

  revalidateProduct(saved)

  return { ok: true, id: saved.id, updatedAt: saved.updated_at, tutorialUrl: product.tutorial_url }
}

/**
 * Cambio rápido desde el listado. Pasa por save_product para respetar las mismas reglas
 * que el formulario. Gana el último cambio: si la fila cambió entre la lectura y el
 * guardado, se vuelve a leer una vez.
 */
export async function quickUpdateProduct(id: string, input: QuickPatch): Promise<{ ok: boolean }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!isAdmin(user)) return { ok: false }

  const patch = parseQuickPatch(input)
  if (!patch || typeof id !== "string" || !isUuid(id)) return { ok: false }

  for (let attempt = 1; attempt <= 2; attempt++) {
    const row = await getAdminProduct(id)
    if (!row) return { ok: false }

    const { product, media } = buildQuickUpdate(row, patch)
    const { data, error } = await supabase.rpc("save_product", {
      p_product: product,
      p_media: media,
      p_expected_updated_at: row.updated_at,
    })
    if (!error) {
      revalidateProduct(data as SavedRow)
      return { ok: true }
    }
    if (!error.message.includes("stale_product") || attempt === 2) {
      console.error("Falló el cambio rápido:", error.code, error.message)
      break
    }
  }
  return { ok: false }
}
