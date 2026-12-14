// Solo servidor. Mueve la foto privada de un envío web al bucket público cuando se publica.
import type { SupabaseClient } from "@supabase/supabase-js"
import { PRODUCT_IMAGES_BUCKET } from "../product-rules.ts"
import { buildTestimonialPhotoPath } from "../testimonial-rules.ts"

export const PENDING_PHOTOS_BUCKET = "testimonial-submissions"

async function removeQuietly(supabase: SupabaseClient, bucket: string, path: string, what: string) {
  const { error } = await supabase.storage.from(bucket).remove([path])
  if (error) console.error(`No se pudo borrar ${what}:`, path, error.message)
}

/**
 * Publica un testimonio web que todavía no tiene foto pública. `publish` hace el UPDATE
 * (is_active incluido) y recibe la URL pública de la foto copiada, o null si no hay nada que copiar;
 * devuelve si guardó. Si la copia falla no se llama a `publish`: no se publica a medias.
 * La limpieza del original es de mejor esfuerzo y nunca cambia el resultado.
 */
export async function publishWithPendingPhoto(
  supabase: SupabaseClient,
  id: string,
  currentImageUrl: string | null,
  publish: (promotedUrl: string | null) => Promise<boolean>,
): Promise<{ ok: boolean; photoCopyFailed?: boolean }> {
  if (currentImageUrl !== null) return { ok: await publish(null) }

  const { data: contact, error: contactError } = await supabase
    .from("testimonial_contacts")
    .select("pending_photo_path")
    .eq("testimonial_id", id)
    .maybeSingle()
  if (contactError) {
    console.error("No se pudo leer la foto pendiente:", contactError.code, contactError.message)
    return { ok: false, photoCopyFailed: true }
  }
  const pendingPath: string | null = contact?.pending_photo_path ?? null
  if (!pendingPath) return { ok: await publish(null) }

  const publicPath = buildTestimonialPhotoPath(id, crypto.randomUUID(), "jpg")
  const { error: copyError } = await supabase.storage
    .from(PENDING_PHOTOS_BUCKET)
    .copy(pendingPath, publicPath, { destinationBucket: PRODUCT_IMAGES_BUCKET })
  if (copyError) {
    console.error("No se pudo copiar la foto pendiente:", pendingPath, copyError.message)
    return { ok: false, photoCopyFailed: true }
  }

  const publicUrl = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(publicPath).data.publicUrl
  const saved = await publish(publicUrl)
  if (!saved) {
    // La copia quedó sin usar: no dejar huérfano el archivo público
    await removeQuietly(supabase, PRODUCT_IMAGES_BUCKET, publicPath, "la foto copiada")
    return { ok: false }
  }

  const { error: clearError } = await supabase
    .from("testimonial_contacts")
    .update({ pending_photo_path: null })
    .eq("testimonial_id", id)
  if (clearError) console.error("No se pudo limpiar la foto pendiente:", clearError.code, clearError.message)
  await removeQuietly(supabase, PENDING_PHOTOS_BUCKET, pendingPath, "la foto privada")
  return { ok: true }
}

/**
 * Descarta la foto privada de un envío web que el admin rechazó: limpia la referencia y borra el objeto.
 * Es de mejor esfuerzo: nunca lanza ni cambia el resultado del guardado.
 */
export async function discardPendingPhoto(supabase: SupabaseClient, id: string): Promise<void> {
  const { data: contact, error: readError } = await supabase
    .from("testimonial_contacts")
    .select("pending_photo_path")
    .eq("testimonial_id", id)
    .maybeSingle()
  if (readError) {
    console.error("No se pudo leer la foto pendiente:", readError.code, readError.message)
    return
  }
  const pendingPath: string | null = contact?.pending_photo_path ?? null
  if (!pendingPath) return

  const { error: clearError } = await supabase.from("testimonial_contacts").update({ pending_photo_path: null }).eq("testimonial_id", id)
  if (clearError) {
    // Sin limpiar la referencia, borrar el objeto la dejaría apuntando a nada
    console.error("No se pudo limpiar la foto pendiente:", clearError.code, clearError.message)
    return
  }
  await removeQuietly(supabase, PENDING_PHOTOS_BUCKET, pendingPath, "la foto privada")
}
