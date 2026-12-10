// Reglas puras de testimonios: sin dependencias de Next ni de Supabase, para poder testearlas.
import { z } from "zod"
import { adminError, type AdminErrorKey } from "./i18n/keys.ts"
import { storagePathFromUrl } from "./product-rules.ts"

export const MAX_AUTHOR_LENGTH = 120
export const MAX_QUOTE_LENGTH = 1500

const testimonialSchema = z.object({
  id: z.uuid(adminError("invalidData")),
  author: z
    .string()
    .trim()
    .min(1, adminError("testimonialAuthorRequired"))
    .max(MAX_AUTHOR_LENGTH, adminError("testimonialAuthorTooLong")),
  quote: z
    .string()
    // El textarea envía CRLF en un submit nativo: se guarda siempre con LF
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(1, adminError("testimonialQuoteRequired"))
        .max(MAX_QUOTE_LENGTH, adminError("testimonialQuoteTooLong")),
    ),
  imageUrl: z.string().min(1, adminError("testimonialPhotoRequired")),
  isActive: z.boolean(),
})

export type TestimonialInput = z.input<typeof testimonialSchema>
export type TestimonialField = keyof TestimonialInput
export type TestimonialErrors = Partial<Record<TestimonialField, AdminErrorKey>>

export function parseTestimonialInput(
  input: unknown,
): { success: true; data: z.output<typeof testimonialSchema> } | { success: false; errors: TestimonialErrors } {
  const parsed = testimonialSchema.safeParse(input)
  if (parsed.success) return { success: true, data: parsed.data }

  const errors: TestimonialErrors = {}
  for (const issue of parsed.error.issues) {
    const field = (issue.path[0] ?? "id") as TestimonialField
    errors[field] ??= issue.message as AdminErrorKey
  }
  return { success: false, errors }
}

export function buildTestimonialPhotoPath(testimonialId: string, fileId: string, extension: string): string {
  return `testimonials/${testimonialId}/${fileId}.${extension}`
}

export function isAllowedTestimonialImage(url: string, testimonialId: string, supabaseUrl: string): boolean {
  if (url.includes("..")) return false
  // Imágenes incluidas en el repositorio
  if (/^\/images\/[\w\-./]+$/.test(url)) return true
  const path = storagePathFromUrl(url, supabaseUrl)
  const folder = `testimonials/${testimonialId}/`
  if (!path?.startsWith(folder)) return false
  return /^[\w-]+\.(jpg|png|webp)$/.test(path.slice(folder.length))
}

/**
 * Miniaturas visibles del carrusel, con el seleccionado exactamente al medio: una cantidad
 * impar de hasta 5, en una sola fila. Los demás se alcanzan avanzando por los vecinos.
 * En el celular solo entran el seleccionado y uno a cada lado (wideOnly oculta el resto).
 * Con menos de tres no hay centro posible y moverlas solo las intercambiaría.
 */
export function carouselWindow(count: number, activeIndex: number): { index: number; wideOnly: boolean }[] {
  if (count < 3) return Array.from({ length: count }, (_, index) => ({ index, wideOnly: false }))
  const radius = Math.min(2, Math.floor((count - 1) / 2))
  return Array.from({ length: radius * 2 + 1 }, (_, position) => {
    const offset = position - radius
    return { index: (activeIndex + offset + count) % count, wideOnly: Math.abs(offset) > 1 }
  })
}

/** Párrafos separados por una línea en blanco (un testimonio puede firmar varias frases). */
export function quoteParagraphs(quote: string): string[] {
  return quote
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}
