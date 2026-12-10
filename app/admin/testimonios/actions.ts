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

export async function saveTestimonial(input: TestimonialInput, isNew: boolean): Promise<SaveTestimonialResult> {
  const supabase = await adminClient()
  if (!supabase) return { ok: false, message: adminError("notAuthorized") }

  const parsed = parseTestimonialInput(input)
  if (!parsed.success) return { ok: false, errors: parsed.errors }
  const { id, author, quote, imageUrl, isActive } = parsed.data

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (!isAllowedTestimonialImage(imageUrl, id, supabaseUrl)) {
    return { ok: false, errors: { imageUrl: adminError("photoInvalidUrl") } }
  }

  const row = { author, quote, image_url: imageUrl, is_active: isActive }
  let previousUrl: string | null = null

  if (isNew) {
    const { error } = await supabase.from("testimonials").insert({ id, ...row })
    if (error) {
      console.error("Falló el alta del testimonio:", error.code, error.message)
      return { ok: false, message: adminError("testimonialSaveFailed") }
    }
  } else {
    const { data: current } = await supabase.from("testimonials").select("image_url").eq("id", id).maybeSingle()
    if (!current) return { ok: false, message: adminError("testimonialNotFound") }
    previousUrl = current.image_url

    const { data, error } = await supabase.from("testimonials").update(row).eq("id", id).select("id")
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
