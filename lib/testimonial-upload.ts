// Solo navegador. Prepara la foto del visitante y la sube al bucket privado con un ticket del servidor.
import { submissionError, type SubmissionErrorKey } from "@/lib/i18n/keys"
import { createClient } from "@/lib/supabase/client"
import {
  fitWithin,
  MAX_INPUT_PHOTO_BYTES,
  MAX_OUTPUT_PHOTO_BYTES,
  MAX_PHOTO_SIDE,
} from "@/lib/testimonial-submission-rules"

export const PENDING_PHOTOS_BUCKET = "testimonial-submissions"
const JPEG_QUALITY = 0.85

export type PreparedPhoto = { ok: true; blob: Blob } | { ok: false; message: SubmissionErrorKey }

/**
 * Redibuja la foto en un canvas y la exporta como JPEG: así se achica y se pierden el EXIF y el GPS,
 * sin depender de lo que traiga el archivo original.
 */
export async function prepareTestimonialPhoto(file: File): Promise<PreparedPhoto> {
  if (!file.type.startsWith("image/")) return { ok: false, message: submissionError("photoNotImage") }
  if (file.size > MAX_INPUT_PHOTO_BYTES) return { ok: false, message: submissionError("photoInputTooLarge") }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  } catch {
    return { ok: false, message: submissionError("photoDecode") }
  }

  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_PHOTO_SIDE)
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) return { ok: false, message: submissionError("photoDecode") }

    // JPEG no tiene transparencia: sin fondo, un PNG con alfa quedaría negro
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width, height)
    context.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY))
    if (!blob) return { ok: false, message: submissionError("photoDecode") }
    if (blob.size > MAX_OUTPUT_PHOTO_BYTES) return { ok: false, message: submissionError("photoTooLarge") }
    return { ok: true, blob }
  } finally {
    bitmap.close()
  }
}

/** `path` es el que devolvió el ticket: Storage rechaza cualquier otro. */
export async function uploadPendingTestimonialPhoto(path: string, blob: Blob): Promise<boolean> {
  const { error } = await createClient()
    .storage.from(PENDING_PHOTOS_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false })
  if (error) console.error("Error al subir la foto del testimonio:", error.message)
  return !error
}
