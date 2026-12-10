"use server"

import { createClient } from "@/lib/supabase/server"
import { getSafeRedirect } from "@/lib/auth-redirect"
import { authFailure } from "@/lib/auth-errors"
import type { AuthErrorKey } from "@/lib/i18n/keys"

// Los errores son claves de mensajes: el cliente los traduce
type LoginResult = { error: AuthErrorKey } | { redirectTo: string }

export async function login(formData: FormData): Promise<LoginResult> {
  const supabase = await createClient()

  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return authFailure(error)
  }

  // El cliente navega: así puede sincronizar la sesión del header antes de cambiar de página
  return { redirectTo: getSafeRedirect(formData.get("next") as string | null) }
}
