"use server"

import { revalidatePath } from "next/cache"
import { adminError, type AdminErrorKey } from "@/lib/i18n/keys"
import { isAdmin, isUuid, PRODUCT_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/product-rules"
import { createClient } from "@/lib/supabase/server"
import { isAllowedTestimonialImage, parseTestimonialInput, type TestimonialErrors, type TestimonialInput } from "@/lib/testimonial-rules"

export type SaveTestimonialResult =
  | { ok: true }
  | { ok: false; message?: AdminErrorKey; errors?: TestimonialErrors }

// RLS ya lo impide; esto evita el viaje y devuelve un mensaje claro
async function adminClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return isAdmin(user) ? supabase : null
}

function revalidateTestimonials() {
  revalidatePath("/")
  revalidatePath("/admin/testimonios")
}

/** expectedUpdatedAt null = alta. */
export async function saveTestimonial(input: TestimonialInput, expectedUpdatedAt: string | null): Promise<SaveTestimonialResult> {
  const supabase = await adminClient()
  if (!supabase) return { ok: false, message: adminError("notAuthorized") }

  const parsed = parseTestimonialInput(input)
  if (!parsed.success) return { ok: false, errors: parsed.errors }
  const { id, author, quote, imageUrl, isActive } = parsed.data

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (imageUrl !== null && !isAllowedTestimonialImage(imageUrl, id, supabaseUrl)) {
    return { ok: false, errors: { imageUrl: adminError("photoInvalidUrl") } }
  }

  const row = { author, quote, image_url: imageUrl, is_active: isActive }
  let previousUrl: string | null = null

  if (expectedUpdatedAt === null) {
    const { error } = await supabase.from("testimonials").insert({ id, ...row })
    if (error) {
      console.error("Falló el alta del testimonio:", error.code, error.message)
      return { ok: false, message: adminError("testimonialSaveFailed") }
    }
  } else {
    const { data: current } = await supabase.from("testimonials").select("image_url, updated_at").eq("id", id).maybeSingle()
    if (!current) return { ok: false, message: adminError("testimonialNotFound") }
    if (current.updated_at !== expectedUpdatedAt) return { ok: false, message: adminError("testimonialStale") }
    previousUrl = current.image_url

    const { data, error } = await supabase
      .from("testimonials")
      .update(row)
      .eq("id", id)
      // Si alguien guardó entre la lectura y esta escritura, no se pisa
      .eq("updated_at", expectedUpdatedAt)
      .select("id")
    // RLS no devuelve error si no puede escribir: se comprueba que haya cambiado una fila
    if (error || !data?.length) {
      console.error("Falló la edición del testimonio:", error?.code, error?.message)
      return { ok: false, message: adminError("testimonialSaveFailed") }
    }
  }

  // La foto reemplazada se borra recién después de guardar
  const oldPath = previousUrl && previousUrl !== imageUrl ? storagePathFromUrl(previousUrl, supabaseUrl) : null
  if (oldPath?.startsWith(`testimonials/${id}/`)) {
    const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([oldPath])
    if (error) console.error("No se pudo borrar la foto anterior:", oldPath, error.message)
  }

  revalidateTestimonials()
  return { ok: true }
}

export async function setTestimonialPublished(id: string, published: boolean): Promise<{ ok: boolean }> {
  const supabase = await adminClient()
  if (!supabase || typeof id !== "string" || !isUuid(id) || typeof published !== "boolean") return { ok: false }

  const { data, error } = await supabase.from("testimonials").update({ is_active: published }).eq("id", id).select("id")
  if (error || !data?.length) {
    console.error("No se pudo publicar u ocultar el testimonio:", error?.code, error?.message)
    return { ok: false }
  }
  revalidateTestimonials()
  return { ok: true }
}
