// Reglas puras del lado servidor para el envío de testimonios (usan node:crypto: no importar desde el navegador).
import { createHash } from "node:crypto"

// Claves de prueba oficiales de Cloudflare: siempre aprueban. Solo fuera de producción.
const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA"
const TURNSTILE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA"

const PENDING_PHOTO_PATTERN = /^pending\/[0-9a-f-]{36}\.jpg$/

/** Ruta que emite el ticket de subida: nunca se acepta otra. */
export function isPendingPhotoPath(path: unknown): path is string {
  return typeof path === "string" && PENDING_PHOTO_PATTERN.test(path)
}

/** Detrás del proxy de Vercel la IP real es la primera de x-forwarded-for. */
export function clientIpFromHeaders(forwardedFor: string | null, realIp: string | null): string {
  const first = forwardedFor?.split(",")[0]?.trim()
  if (first) return first
  return realIp?.trim() || "unknown"
}

/** Se guarda solo el hash: la base nunca ve la IP. El secreto evita deshacerlo por fuerza bruta. */
export function hashClientIp(ip: string, secret: string): string {
  return createHash("sha256").update(`${ip}:${secret}`).digest("hex")
}

/**
 * Las claves de prueba de Cloudflare no devuelven `action`: ese resultado se acepta solo
 * fuera de producción, donde además la clave real nunca lo produce.
 */
export function isValidTurnstileResult(
  json: unknown,
  expectedAction: string,
  expectedHostname: string | null,
  nodeEnv?: string,
): boolean {
  if (typeof json !== "object" || json === null) return false
  const { success, action, hostname, metadata } = json as {
    success?: unknown
    action?: unknown
    hostname?: unknown
    metadata?: { result_with_testing_key?: unknown }
  }
  if (success !== true) return false
  if (nodeEnv !== "production" && metadata?.result_with_testing_key === true) return true
  // El token tiene que haberse resuelto en este mismo sitio y para este formulario
  return action === expectedAction && expectedHostname !== null && hostname === expectedHostname
}

/** Host de la petición sin puerto; en Vercel x-forwarded-host trae el dominio público. */
export function requestHostname(forwardedHost: string | null, host: string | null): string | null {
  const value = (forwardedHost?.split(",")[0] || host || "").trim().toLowerCase()
  const hostname = value.replace(/:\d+$/, "")
  return hostname || null
}

/** Sin clave en producción no hay respuesta: el envío queda cerrado. */
export function resolveTurnstileSecret(secret: string | undefined, nodeEnv: string | undefined): string | null {
  if (secret) return secret
  return nodeEnv === "production" ? null : TURNSTILE_TEST_SECRET_KEY
}

// La site key es pública (viaja al navegador): se deja como valor por defecto de producción
const TURNSTILE_PRODUCTION_SITE_KEY = "0x4AAAAAAGvAZ4IBoAQ9STD-"

export function resolveTurnstileSiteKey(siteKey: string | undefined, nodeEnv: string | undefined): string {
  if (siteKey) return siteKey
  return nodeEnv === "production" ? TURNSTILE_PRODUCTION_SITE_KEY : TURNSTILE_TEST_SITE_KEY
}
