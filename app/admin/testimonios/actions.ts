"use server"

import { revalidatePath } from "next/cache"
import { adminError, type AdminErrorKey } from "@/lib/i18n/keys"
import { discardPendingPhoto, PENDING_PHOTOS_BUCKET, publishWithPendingPhoto } from "@/lib/admin/testimonial-photo"
import { isAdmin, isUuid, PRODUCT_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/product-rules"
import { createClient } from "@/lib/supabase/server"
import { isPendingPhotoPath } from "@/lib/testimonial-request-rules"
import { isAllowedTestimonialImage, parseTestimonialInput, pendingPhotoAction, type TestimonialErrors, type TestimonialInput } from "@/lib/testimonial-rules"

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
  const { id, author, quote, imageUrl, isActive, keepPendingPhoto } = parsed.data

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (imageUrl !== null && !isAllowedTestimonialImage(imageUrl, id, supabaseUrl)) {
    return { ok: false, errors: { imageUrl: adminError("photoInvalidUrl") } }
  }

  if (expectedUpdatedAt === null) {
    // Alta desde el panel: la autorización se da por hecha (la carga un admin)
    const { error } = await supabase.from("testimonials").insert({ id, author, quote, image_url: imageUrl, is_active: isActive })
    if (error) {
      console.error("Falló el alta del testimonio:", error.code, error.message)
      return { ok: false, message: adminError("testimonialSaveFailed") }
    }
    revalidateTestimonials()
    return { ok: true }
  }

  const { data: current } = await supabase
    .from("testimonials")
    .select("image_url, updated_at, publication_consent")
    .eq("id", id)
    .maybeSingle()
  if (!current) return { ok: false, message: adminError("testimonialNotFound") }
  if (current.updated_at !== expectedUpdatedAt) return { ok: false, message: adminError("testimonialStale") }
  // La base también lo impide (check constraint); acá se devuelve un mensaje claro
  if (isActive && !current.publication_consent) {
    return { ok: false, errors: { isActive: adminError("testimonialConsentRequired") } }
  }

  let savedImageUrl = imageUrl
  const update = async (promotedUrl: string | null) => {
    savedImageUrl = promotedUrl ?? imageUrl
    const { data, error } = await supabase
      .from("testimonials")
      .update({ author, quote, image_url: savedImageUrl, is_active: isActive })
      .eq("id", id)
      // Si alguien guardó entre la lectura y esta escritura, no se pisa
      .eq("updated_at", expectedUpdatedAt)
      .select("id")
    // RLS no devuelve error si no puede escribir: se comprueba que haya cambiado una fila
    if (error || !data?.length) {
      console.error("Falló la edición del testimonio:", error?.code, error?.message)
      return false
    }
    return true
  }

  // Al publicar un envío web sin foto pública, su foto privada pasa al bucket público en el mismo guardado,
  // pero solo si el admin no la rechazó en el formulario
  const pendingAction = pendingPhotoAction({ keepPendingPhoto, imageUrl, isActive })
  const result = pendingAction === "promote" ? await publishWithPendingPhoto(supabase, id, imageUrl, update) : { ok: await update(null) }
  if (!result.ok) {
    const message = "photoCopyFailed" in result && result.photoCopyFailed ? "testimonialPhotoCopyFailed" : "testimonialSaveFailed"
    return { ok: false, message: adminError(message) }
  }

  // Rechazada por el admin: se descarta recién después de guardar (la promovida ya se limpió sola)
  if (pendingAction === "discard") await discardPendingPhoto(supabase, id)

  // La foto reemplazada se borra recién después de guardar
  const previousUrl: string | null = current.image_url
  const oldPath = previousUrl && previousUrl !== savedImageUrl ? storagePathFromUrl(previousUrl, supabaseUrl) : null
  if (oldPath?.startsWith(`testimonials/${id}/`)) {
    const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([oldPath])
    if (error) console.error("No se pudo borrar la foto anterior:", oldPath, error.message)
  }

  revalidateTestimonials()
  return { ok: true }
}

export async function setTestimonialPublished(id: string, published: boolean): Promise<{ ok: boolean; message?: AdminErrorKey }> {
  const supabase = await adminClient()
  if (!supabase || typeof id !== "string" || !isUuid(id) || typeof published !== "boolean") return { ok: false }

  const { data: current } = await supabase.from("testimonials").select("image_url, publication_consent").eq("id", id).maybeSingle()
  if (!current) return { ok: false, message: adminError("testimonialNotFound") }
  if (published && !current.publication_consent) return { ok: false, message: adminError("testimonialConsentRequired") }

  const update = async (promotedUrl: string | null) => {
    const { data, error } = await supabase
      .from("testimonials")
      .update({ is_active: published, ...(promotedUrl ? { image_url: promotedUrl } : {}) })
      .eq("id", id)
      .select("id")
    if (error || !data?.length) {
      console.error("No se pudo publicar u ocultar el testimonio:", error?.code, error?.message)
      return false
    }
    return true
  }

  const result = published ? await publishWithPendingPhoto(supabase, id, current.image_url, update) : { ok: await update(null) }
  if (!result.ok) {
    const failedCopy = "photoCopyFailed" in result && result.photoCopyFailed
    return { ok: false, message: failedCopy ? adminError("testimonialPhotoCopyFailed") : undefined }
  }
  revalidateTestimonials()
  return { ok: true }
}

export async function deleteTestimonial(id: string): Promise<{ ok: boolean; message?: AdminErrorKey }> {
  const supabase = await adminClient()
  if (!supabase) return { ok: false, message: adminError("notAuthorized") }
  if (typeof id !== "string" || !isUuid(id)) return { ok: false, message: adminError("invalidData") }

  // Hay que leer las fotos antes: al borrar la fila, el contacto se va en cascada
  const [{ data: row }, { data: contact }] = await Promise.all([
    supabase.from("testimonials").select("image_url").eq("id", id).maybeSingle(),
    supabase.from("testimonial_contacts").select("pending_photo_path").eq("testimonial_id", id).maybeSingle(),
  ])
  if (!row) return { ok: false, message: adminError("testimonialNotFound") }

  const { data, error } = await supabase.from("testimonials").delete().eq("id", id).select("id")
  // RLS no devuelve error si no puede borrar: se comprueba que haya desaparecido una fila
  if (error || data?.length !== 1) {
    console.error("Falló el borrado del testimonio:", error?.code, error?.message)
    return { ok: false, message: adminError("testimonialDeleteFailed") }
  }

  // La fila ya no existe: si una foto no se puede borrar queda huérfana y se registra
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const publicPath = row.image_url ? storagePathFromUrl(row.image_url, supabaseUrl) : null
  if (publicPath?.startsWith(`testimonials/${id}/`)) {
    const { error: removeError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([publicPath])
    if (removeError) console.error("No se pudo borrar la foto pública:", publicPath, removeError.message)
  }
  const pendingPath: unknown = contact?.pending_photo_path
  if (isPendingPhotoPath(pendingPath)) {
    const { error: removeError } = await supabase.storage.from(PENDING_PHOTOS_BUCKET).remove([pendingPath])
    if (removeError) console.error("No se pudo borrar la foto privada:", pendingPath, removeError.message)
  }

  revalidateTestimonials()
  return { ok: true }
}
