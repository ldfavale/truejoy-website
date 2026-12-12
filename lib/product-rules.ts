// Reglas puras de productos: sin dependencias de Next ni de Supabase, para poder testearlas.
import type { CatalogProduct } from "./types.ts"
import { adminError, type AdminErrorKey } from "./i18n/keys.ts"

export const PRODUCT_IMAGES_BUCKET = "product-images"
export const MAX_PHOTOS = 8
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024

const PHOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}
export const ACCEPTED_PHOTO_TYPES = Object.keys(PHOTO_EXTENSIONS)

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value)
}

export function slugify(name: string): string {
  // NFD separa los diacríticos: así también ñ pasa a n
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function validatePhotoFile(
  file: { type: string; size: number },
  currentCount: number,
): AdminErrorKey | null {
  if (currentCount >= MAX_PHOTOS) return adminError("photoLimit")
  if (!(file.type in PHOTO_EXTENSIONS)) return adminError("photoFormat")
  if (file.size > MAX_PHOTO_BYTES) return adminError("photoTooLarge")
  return null
}

export function buildStoragePath(productId: string, fileId: string, mimeType: string): string {
  return `products/${productId}/${fileId}.${PHOTO_EXTENSIONS[mimeType]}`
}

function publicPrefix(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`
}

/** Ruta dentro del bucket, o null si la URL no es un archivo de Storage (ej: /images/...). */
export function storagePathFromUrl(url: string, supabaseUrl: string): string | null {
  const prefix = publicPrefix(supabaseUrl)
  return url.startsWith(prefix) ? url.slice(prefix.length) : null
}

export function isAllowedMediaUrl(url: string, productId: string, supabaseUrl: string): boolean {
  if (url.includes("..")) return false
  // Imágenes incluidas en el repositorio (los productos existentes)
  if (/^\/images\/[\w\-./]+$/.test(url)) return true
  const path = storagePathFromUrl(url, supabaseUrl)
  const folder = `products/${productId}/`
  if (!path?.startsWith(folder)) return false
  return /^[\w-]+\.(jpg|png|webp)$/.test(path.slice(folder.length))
}

const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com"]

export function normalizeYouTubeUrl(input: string): string | null {
  const trimmed = input.trim()
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`)
  } catch {
    return null
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null

  const segments = url.pathname.split("/").filter(Boolean)
  let id: string | null = null
  if (url.hostname === "youtu.be") {
    if (segments.length === 1) id = segments[0]
  } else if (YOUTUBE_HOSTS.includes(url.hostname)) {
    if (url.pathname === "/watch") id = url.searchParams.get("v")
    // /embed/ se acepta para que un link ya normalizado se pueda volver a guardar
    else if (segments.length === 2 && ["shorts", "embed"].includes(segments[0])) id = segments[1]
  }

  return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null
}

interface RoleCarrier {
  app_metadata?: Record<string, unknown>
}

/** Solo app_metadata: user_metadata lo puede editar el propio usuario. */
export function isAdmin(user: RoleCarrier | null | undefined): boolean {
  return user?.app_metadata?.role === "admin"
}

export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/")
}

export function getAdminRedirect(
  pathname: string,
  user: RoleCarrier | null | undefined,
): "/login" | "/" | null {
  if (!isAdminPath(pathname)) return null
  if (!user) return "/login"
  return isAdmin(user) ? null : "/"
}

/** Texto alternativo cargado por el admin, o null: la interfaz muestra entonces "<nombre> - foto N de M". */
export function customPhotoAlt(alt: string | null | undefined): string | null {
  return alt?.trim() || null
}

export const CATALOG_PLACEHOLDER = "/images/placeholder.jpg"

/** Fotos de la tarjeta del catálogo: `media` por posición; si no hay, `image_url`; si no, el placeholder. */
export function catalogPhotos(
  product: Pick<CatalogProduct, "image_url" | "media">,
): { url: string; alt: string | null }[] {
  const media = [...(product.media ?? [])]
    .filter((photo) => photo.url)
    .sort((a, b) => a.position - b.position)
    .map((photo) => ({ url: photo.url, alt: customPhotoAlt(photo.alt) }))
  if (media.length > 0) return media
  return [{ url: product.image_url || CATALOG_PLACEHOLDER, alt: null }]
}
