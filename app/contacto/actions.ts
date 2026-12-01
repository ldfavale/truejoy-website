"use server"

import { parseContactInput, type ContactFormInput } from "@/lib/contact-schema"
import { sendContactEmail } from "@/lib/contact-email"
import { contactError, type ContactErrorKey } from "@/lib/i18n/keys"

// Los errores son claves de mensajes: el cliente las traduce
export type ContactResult = { ok: true } | { ok: false; error: ContactErrorKey }

export async function sendContactMessage(input: ContactFormInput): Promise<ContactResult> {
  const parsed = parseContactInput(input)
  if (!parsed.ok) return parsed
  // Bot: misma respuesta que un envío real, sin mandar nada
  if (parsed.spam) return { ok: true }

  try {
    await sendContactEmail(parsed.data, {
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL,
    })
    return { ok: true }
  } catch (error) {
    // El detalle solo va al log del servidor, nunca al visitante
    console.error("[contacto] no se pudo enviar el mensaje", error)
    return { ok: false, error: contactError("sendFailed") }
  }
}
