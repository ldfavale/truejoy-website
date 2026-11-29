// Esquema único de validación: lo usan el formulario (cliente) y la server action.
import { z } from "zod"
import { adminMessages } from "./admin/messages.ts"
import { isUuid, MAX_PHOTOS, normalizeYouTubeUrl } from "./product-rules.ts"

const errors = adminMessages.errors

export const AGE_RANGES = ["2 - 5", "6 - 12", "12 - 120"] as const
export const MAX_NAME_LENGTH = 120
const MAX_PRICE = 99999999.99 // numeric(10, 2)
const MAX_INT = 2147483647

const optionalText = z
  .string()
  .transform((value) => value.trim() || null)

function toPrice(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  const value = Number(normalized)
  return value > 0 && value <= MAX_PRICE ? value : null
}

function toInteger(raw: string, min: number): number | null {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  return value >= min && value <= MAX_INT ? value : null
}

function optionalNumber(parse: (raw: string) => number | null, message: string) {
  return z.string().transform((raw, ctx) => {
    if (!raw.trim()) return null
    const value = parse(raw)
    if (value === null) ctx.addIssue({ code: z.ZodIssueCode.custom, message })
    return value
  })
}

function requiredNumber(parse: (raw: string) => number | null, message: string) {
  return z.string().transform((raw, ctx) => {
    const value = parse(raw)
    if (value === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message })
      return z.NEVER
    }
    return value
  })
}

const schema = z.object({
  id: z.string().refine(isUuid, errors.invalidData),
  name: z.string().trim().min(1, errors.nameRequired).max(MAX_NAME_LENGTH, errors.nameTooLong),
  slug: z
    .string()
    .trim()
    // Un UUID no puede ser slug: proxy.ts lo trataría como un link viejo
    .refine((slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && !isUuid(slug), errors.slugFormat),
  description: optionalText,
  price: requiredNumber(toPrice, errors.price),
  compareAtPrice: optionalNumber(toPrice, errors.compareAtPrice),
  stock: requiredNumber((raw) => toInteger(raw, 0), errors.stock),
  category: optionalText,
  ageRange: optionalText,
  playersMin: optionalNumber((raw) => toInteger(raw, 1), errors.playersMin),
  playersMax: optionalNumber((raw) => toInteger(raw, 1), errors.playersMin),
  durationMinutes: optionalNumber((raw) => toInteger(raw, 1), errors.duration),
  sku: optionalText,
  contents: optionalText,
  tutorialUrl: z.string().transform((raw, ctx) => {
    if (!raw.trim()) return null
    const url = normalizeYouTubeUrl(raw)
    if (!url) ctx.addIssue({ code: z.ZodIssueCode.custom, message: errors.youtube })
    return url
  }),
  isActive: z.boolean(),
  featured: z.boolean(),
  media: z.array(z.object({ url: z.string().min(1), alt: optionalText })).max(MAX_PHOTOS, errors.photoLimit),
})

export type ProductFormInput = z.input<typeof schema>
export type ProductField = keyof ProductFormInput
export type ProductErrors = Partial<Record<ProductField, string>>

type Parsed = z.output<typeof schema>

// Reglas entre campos: se evalúan aparte para que se muestren aunque fallen otros campos
function crossFieldErrors(input: ProductFormInput): ProductErrors {
  const result: ProductErrors = {}
  const price = toPrice(input.price)
  const compareAt = toPrice(input.compareAtPrice)
  if (price !== null && compareAt !== null && compareAt <= price) {
    result.compareAtPrice = errors.compareAtPrice
  }
  const min = toInteger(input.playersMin, 1)
  const max = toInteger(input.playersMax, 1)
  if (min !== null && max !== null && min > max) result.playersMax = errors.playersRange
  if (input.isActive && input.media.length === 0) result.media = errors.photoRequired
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
      category: data.category,
      age_range: data.ageRange,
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
  | { success: false; errors: ProductErrors; message?: string } {
  const parsed = schema.safeParse(input)
  const cross = shape.safeParse(input).success ? crossFieldErrors(input as ProductFormInput) : {}

  const fieldErrors: ProductErrors = {}
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      // Un tipo equivocado no viene del formulario: es un payload inválido
      if (issue.code === z.ZodIssueCode.invalid_type) {
        return { success: false, errors: {}, message: errors.invalidData }
      }
      const field = issue.path[0] as ProductField
      fieldErrors[field] ??= issue.message
    }
  }

  const allErrors = { ...cross, ...fieldErrors }
  if (!parsed.success || Object.keys(allErrors).length > 0) {
    return { success: false, errors: allErrors }
  }
  return { success: true, data: toDatabase(parsed.data) }
}
