// Esquema único de validación: lo usan el formulario (cliente) y la server action.
import { z } from "zod"
import { normalizeTags } from "./product-tags.ts"
import { adminError, type AdminErrorKey } from "./i18n/keys.ts"
import { isUuid, MAX_PHOTOS, normalizeYouTubeUrl } from "./product-rules.ts"

export const AGE_RANGES = ["2 - 5", "6 - 12", "12 - 120"] as const
export const MAX_NAME_LENGTH = 120
const MAX_PRICE = 99999999 // numeric(10, 2)
const MAX_INT = 2147483647

const tagList = z.array(z.string()).transform(normalizeTags)

const optionalText = z
  .string()
  .transform((value) => value.trim() || null)

// Los precios son pesos enteros, sin centésimos
function toPrice(raw: string): number | null {
  const value = toInteger(raw, 1)
  return value !== null && value <= MAX_PRICE ? value : null
}

function toInteger(raw: string, min: number): number | null {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  return value >= min && value <= MAX_INT ? value : null
}

function optionalNumber(parse: (raw: string) => number | null, message: AdminErrorKey) {
  return z.string().transform((raw, ctx) => {
    if (!raw.trim()) return null
    const value = parse(raw)
    if (value === null) ctx.addIssue({ code: "custom", message })
    return value
  })
}

function requiredNumber(parse: (raw: string) => number | null, message: AdminErrorKey) {
  return z.string().transform((raw, ctx) => {
    const value = parse(raw)
    if (value === null) {
      ctx.addIssue({ code: "custom", message })
      return z.NEVER
    }
    return value
  })
}

const schema = z.object({
  id: z.string().refine(isUuid, adminError("invalidData")),
  name: z.string().trim().min(1, adminError("nameRequired")).max(MAX_NAME_LENGTH, adminError("nameTooLong")),
  slug: z
    .string()
    .trim()
    // Un UUID no puede ser slug: proxy.ts lo trataría como un link viejo
    .refine((slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && !isUuid(slug), adminError("slugFormat")),
  description: optionalText,
  price: requiredNumber(toPrice, adminError("price")),
  compareAtPrice: optionalNumber(toPrice, adminError("compareAtPrice")),
  stock: requiredNumber((raw) => toInteger(raw, 0), adminError("stock")),
  categories: tagList,
  ageRanges: tagList,
  playersMin: optionalNumber((raw) => toInteger(raw, 1), adminError("playersMin")),
  playersMax: optionalNumber((raw) => toInteger(raw, 1), adminError("playersMin")),
  durationMinutes: optionalNumber((raw) => toInteger(raw, 1), adminError("duration")),
  sku: optionalText,
  contents: optionalText,
  tutorialUrl: z.string().transform((raw, ctx) => {
    if (!raw.trim()) return null
    const url = normalizeYouTubeUrl(raw)
    if (!url) ctx.addIssue({ code: "custom", message: adminError("youtube") })
    return url
  }),
  isActive: z.boolean(),
  featured: z.boolean(),
  media: z.array(z.object({ url: z.string().min(1), alt: optionalText })).max(MAX_PHOTOS, adminError("photoLimit")),
})

export type ProductFormInput = z.input<typeof schema>
export type ProductField = keyof ProductFormInput
/** Claves de mensajes: la interfaz las traduce. */
export type ProductErrors = Partial<Record<ProductField, AdminErrorKey>>

type Parsed = z.output<typeof schema>

// Reglas entre campos: se evalúan aparte para que se muestren aunque fallen otros campos
function crossFieldErrors(input: ProductFormInput): ProductErrors {
  const result: ProductErrors = {}
  const price = toPrice(input.price)
  const compareAt = toPrice(input.compareAtPrice)
  if (price !== null && compareAt !== null && compareAt <= price) {
    result.compareAtPrice = adminError("compareAtPrice")
  }
  const min = toInteger(input.playersMin, 1)
  const max = toInteger(input.playersMax, 1)
  if (min !== null && max !== null && min > max) result.playersMax = adminError("playersRange")
  if (input.isActive && input.media.length === 0) result.media = adminError("photoRequired")
  return result
}

function toDatabase(data: Parsed) {
  return {
    product: {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      price: data.price,
      compare_at_price: data.compareAtPrice,
      stock: data.stock,
      categories: data.categories,
      age_ranges: data.ageRanges,
      players_min: data.playersMin,
      players_max: data.playersMax,
      duration_minutes: data.durationMinutes,
      sku: data.sku,
      contents: data.contents,
      tutorial_url: data.tutorialUrl,
      is_active: data.isActive,
      featured: data.featured,
    },
    media: data.media,
  }
}

const shape = z.object({
  compareAtPrice: z.string(),
  price: z.string(),
  playersMin: z.string(),
  playersMax: z.string(),
  isActive: z.boolean(),
  media: z.array(z.unknown()),
})

export function parseProductInput(
  input: unknown,
):
  | { success: true; data: ReturnType<typeof toDatabase> }
  | { success: false; errors: ProductErrors; message?: AdminErrorKey } {
  const parsed = schema.safeParse(input)
  const cross = shape.safeParse(input).success ? crossFieldErrors(input as ProductFormInput) : {}

  const fieldErrors: ProductErrors = {}
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      // Un tipo equivocado no viene del formulario: es un payload inválido
      if (issue.code === "invalid_type") {
        return { success: false, errors: {}, message: adminError("invalidData") }
      }
      const field = issue.path[0] as ProductField
      fieldErrors[field] ??= issue.message as AdminErrorKey
    }
  }

  const allErrors = { ...cross, ...fieldErrors }
  if (!parsed.success || Object.keys(allErrors).length > 0) {
    return { success: false, errors: allErrors }
  }
  return { success: true, data: toDatabase(parsed.data) }
}
