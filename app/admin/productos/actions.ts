"use server"

import { revalidatePath } from "next/cache"
import { adminMessages } from "@/lib/admin/messages"
import { isAdmin, isAllowedMediaUrl, PRODUCT_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/product-rules"
import { parseProductInput, type ProductErrors, type ProductFormInput } from "@/lib/product-schema"
import { createClient } from "@/lib/supabase/server"

const errors = adminMessages.errors

export type SaveProductResult =
  | { ok: true; id: string; updatedAt: string; tutorialUrl: string | null }
  | { ok: false; message?: string; errors?: ProductErrors }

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
      return { ok: false, errors: { slug: errors.duplicateSlug } }
    }
    if (error.message.includes("products_pkey")) return { ok: false, message: errors.alreadyCreated }
  }
  if (error.message.includes("stale_product")) return { ok: false, message: errors.stale }
  if (error.message.includes("product_not_found")) return { ok: false, message: errors.notFound }
  if (error.code === "42501") return { ok: false, message: errors.notAuthorized }

  console.error("save_product falló:", error.code, error.message)
  return { ok: false, message: errors.saveFailed }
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
  if (!isAdmin(user)) return { ok: false, message: errors.notAuthorized }

  const parsed = parseProductInput(input)
  if (!parsed.success) return { ok: false, errors: parsed.errors, message: parsed.message }
  const { product, media } = parsed.data

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (!media.every((photo) => isAllowedMediaUrl(photo.url, product.id, supabaseUrl))) {
    return { ok: false, errors: { media: errors.photoInvalidUrl } }
  }
  if (expectedUpdatedAt !== null && typeof expectedUpdatedAt !== "string") {
    return { ok: false, message: errors.invalidData }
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

  revalidatePath("/")
  revalidatePath("/productos")
  revalidatePath(`/productos/${saved.slug}`)
  if (saved.previous_slug && saved.previous_slug !== saved.slug) {
    revalidatePath(`/productos/${saved.previous_slug}`)
  }
  revalidatePath("/admin/productos")

  return { ok: true, id: saved.id, updatedAt: saved.updated_at, tutorialUrl: product.tutorial_url }
}
