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

export async function register(
  formData: FormData,
): Promise<{ error: AuthErrorKey } | { success: "auth.register.success" }> {
  const supabase = await createClient()

  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const name = formData.get("name") as string

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
      },
    },
  })

  if (error) {
    return authFailure(error)
  }

  // Supabase envía un email de confirmación. Informamos al usuario.
  return { success: "auth.register.success" }
}
