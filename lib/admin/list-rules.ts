// Reglas puras del listado del panel: sin dependencias de Next ni de Supabase, para poder testearlas.
import { z } from "zod"
import { MAX_NAME_LENGTH } from "../product-schema.ts"
import { adminError, type AdminErrorKey } from "../i18n/keys.ts"
import type { Product, ProductWithMedia } from "../types.ts"

export const ADMIN_STATUSES = ["todos", "publicados", "archivados", "destacados"] as const
export type AdminStatus = (typeof ADMIN_STATUSES)[number]

export function parseAdminStatus(value: unknown): AdminStatus {
  return ADMIN_STATUSES.find((status) => status === value) ?? "todos"
}

const STATUS_FILTERS = {
  todos: null,
  publicados: ["is_active", true],
  archivados: ["is_active", false],
  destacados: ["featured", true],
} as const

export function statusFilter(status: AdminStatus) {
  return STATUS_FILTERS[status]
}

export function adminListHref(search: string, status: AdminStatus): string {
  const params = new URLSearchParams()
  if (search) params.set("q", search)
  if (status !== "todos") params.set("estado", status)
  const query = params.toString()
  return query ? `/admin/productos?${query}` : "/admin/productos"
}

/** Sin imagen principal no hay fotos que mostrar. Archivar siempre se puede. */
export function canTogglePublished(product: Pick<Product, "is_active" | "image_url">): boolean {
  return product.is_active || Boolean(product.image_url?.trim())
}

const MAX_INT = 2147483647
const stockValue = z.number().int().min(0).max(MAX_INT)

export type StockDraft = { kind: "invalid" } | { kind: "unchanged" } | { kind: "save"; stock: number }

/** badInput: el input numérico entrega "" cuando no puede leer lo escrito. */
export function parseStockDraft(draft: string, saved: number, badInput = false): StockDraft {
  const trimmed = draft.trim()
  if (badInput || !/^\d+$/.test(trimmed)) return { kind: "invalid" }
  const parsed = stockValue.safeParse(Number(trimmed))
  if (!parsed.success) return { kind: "invalid" }
  return parsed.data === saved ? { kind: "unchanged" } : { kind: "save", stock: parsed.data }
}

const nameValue = z
  .string()
  .trim()
  .min(1, adminError("nameRequired"))
  .max(MAX_NAME_LENGTH, adminError("nameTooLong"))

export type NameDraft =
  | { kind: "invalid"; message: AdminErrorKey }
  | { kind: "unchanged" }
  | { kind: "save"; name: string }

export function parseNameDraft(draft: string, saved: string): NameDraft {
  const parsed = nameValue.safeParse(draft)
  if (!parsed.success) return { kind: "invalid", message: parsed.error.issues[0].message as AdminErrorKey }
  return parsed.data === saved.trim() ? { kind: "unchanged" } : { kind: "save", name: parsed.data }
}

const quickPatch = z.discriminatedUnion("field", [
  z.object({ field: z.literal("is_active"), value: z.boolean() }),
  z.object({ field: z.literal("featured"), value: z.boolean() }),
  z.object({ field: z.literal("stock"), value: stockValue }),
  z.object({ field: z.literal("name"), value: nameValue }),
])

export type QuickPatch = z.infer<typeof quickPatch>

export function parseQuickPatch(input: unknown): QuickPatch | null {
  const parsed = quickPatch.safeParse(input)
  return parsed.success ? parsed.data : null
}

/**
 * Argumentos de save_product para cambiar una sola columna. El resto sale tal cual de la
 * base, sin volver a normalizarlo: save_product reescribe la fila y las fotos completas.
 */
export function buildQuickUpdate(row: ProductWithMedia, patch: QuickPatch) {
  const product = {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: row.price,
    compare_at_price: row.compare_at_price,
    stock: row.stock,
    categories: row.categories,
    age_ranges: row.age_ranges,
    players_min: row.players_min,
    players_max: row.players_max,
    duration_minutes: row.duration_minutes,
    sku: row.sku,
    contents: row.contents,
    tutorial_url: row.tutorial_url,
    is_active: row.is_active,
    featured: row.featured,
    [patch.field]: patch.value,
  }
  const photos = [...row.media].sort((a, b) => a.position - b.position).map(({ url, alt }) => ({ url, alt }))
  // Sin filas en product_media se conserva la imagen principal, igual que el formulario
  const media = photos.length === 0 && row.image_url ? [{ url: row.image_url, alt: null }] : photos
  return { product, media }
}
