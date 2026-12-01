// Traduce errores de Supabase Auth a claves de mensajes. Sin dependencias de Next ni de Supabase.
import type { AuthErrorKey } from "./i18n/keys.ts"

// Códigos de @supabase/auth-js (lib/error-codes)
const KEYS_BY_CODE: Record<string, AuthErrorKey> = {
  invalid_credentials: "auth.errors.invalidCredentials",
  user_already_exists: "auth.errors.emailExists",
  email_exists: "auth.errors.emailExists",
  weak_password: "auth.errors.weakPassword",
  email_not_confirmed: "auth.errors.emailNotConfirmed",
  over_request_rate_limit: "auth.errors.rateLimit",
  over_email_send_rate_limit: "auth.errors.rateLimit",
  // Ya existía en el registro antes de mapear por código
  email_address_invalid: "auth.errors.invalidEmail",
}

type Log = (...args: unknown[]) => void

/** El mensaje original de Supabase queda solo en el log del servidor; el usuario ve la clave traducida. */
export function authFailure(
  error: { code?: string; message: string },
  log: Log = console.error,
): { error: AuthErrorKey } {
  log("Error de Supabase Auth:", error.code, error.message)
  return { error: (error.code && KEYS_BY_CODE[error.code]) || "auth.errors.unknown" }
}
