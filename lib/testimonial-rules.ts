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
  // La foto es opcional: vacío = sin foto
  imageUrl: z
    .string()
    .nullish()
    .transform((value) => value?.trim() || null),
  isActive: z.boolean(),
  // false = el admin descartó la foto que envió el visitante (la quitó o subió otra)
  keepPendingPhoto: z.boolean(),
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

/** Iniciales para el avatar sin foto: hasta dos letras, de las dos primeras palabras. */
export function testimonialInitials(author: string): string {
  const words = author.trim().split(/\s+/).filter(Boolean)
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toLocaleUpperCase("es"))
    .join("")
}

export type TestimonialSortKey = "date" | "status" | "consent"
export type TestimonialSortDir = "asc" | "desc"
export type TestimonialSort = { sort: TestimonialSortKey; dir: TestimonialSortDir }

type SearchParams = Record<string, string | string[] | undefined>

/** Orden del listado desde la URL; cualquier valor inválido vuelve al orden por defecto. */
export function parseTestimonialSort(searchParams: SearchParams): TestimonialSort {
  const pick = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
  const sort = pick(searchParams.sort)
  const dir = pick(searchParams.dir)
  return {
    sort: sort === "status" || sort === "consent" ? sort : "date",
    dir: dir === "asc" ? "asc" : "desc",
  }
}

export type PendingPhotoAction = "promote" | "discard" | "keep"

/**
 * Qué hacer con la foto privada del visitante al guardar desde el formulario.
 * Solo se publica si el admin la conservó, no hay otra foto pública y el testimonio queda publicado;
 * si la rechazó (o subió otra) se descarta; si sigue oculto, se deja intacta para decidir después.
 */
export function pendingPhotoAction(input: { keepPendingPhoto: boolean; imageUrl: string | null; isActive: boolean }): PendingPhotoAction {
  if (!input.keepPendingPhoto || input.imageUrl !== null) return "discard"
  return input.isActive ? "promote" : "keep"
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
 * Orden y visibilidad de las miniaturas. Se ven hasta 5 en una sola fila, siempre una
 * cantidad impar para que el seleccionado quede exactamente al medio; en el celular solo
 * él y uno a cada lado. A las demás se llega avanzando por los vecinos.
 * Devuelve siempre todas: si se montaran recién al entrar en la fila, quedarían invisibles
 * (la animación de aparición corre una sola vez).
 * Con menos de tres no hay centro posible y moverlas solo las intercambiaría.
 */
export function carouselItems(count: number, activeIndex: number): { index: number; visibility: "all" | "wide" | "none" }[] {
  const indexes = Array.from({ length: count }, (_, index) => index)
  if (count < 3) return indexes.map((index) => ({ index, visibility: "all" }))

  const radius = Math.min(2, Math.floor((count - 1) / 2))
  return indexes.map((position) => {
    const index = (activeIndex + position - radius + count) % count
    if (position > radius * 2) return { index, visibility: "none" }
    return { index, visibility: Math.abs(position - radius) > 1 ? "wide" : "all" }
  })
}

/**
 * Voces del testimonio, separadas por una línea en blanco (una pareja puede firmar dos en uno).
 * Un salto de línea simple no separa: sigue siendo la misma voz. La interfaz pone comillas a cada una.
 */
export function quoteParagraphs(quote: string): string[] {
  return quote
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}
