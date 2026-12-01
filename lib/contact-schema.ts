// Validación del formulario de contacto: la usan el cliente (solo UX) y la server action (la que manda).
import { z } from "zod"
import { contactError, type ContactErrorKey } from "./i18n/keys.ts"

export const CONTACT_LIMITS = { nameMax: 100, emailMax: 254, messageMin: 10, messageMax: 5000 } as const

export type ContactFormInput = {
  name: string
  email: string
  message: string
  // Señuelo para bots: una persona nunca lo completa
  website: string
}

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, contactError("missingFields"))
    .max(CONTACT_LIMITS.nameMax, contactError("nameTooLong")),
  email: z
    .string()
    .trim()
    .min(1, contactError("missingFields"))
    .max(CONTACT_LIMITS.emailMax, contactError("emailInvalid"))
    .email(contactError("emailInvalid")),
  message: z
    .string()
    .trim()
    .min(1, contactError("missingFields"))
    .min(CONTACT_LIMITS.messageMin, contactError("messageTooShort"))
    .max(CONTACT_LIMITS.messageMax, contactError("messageTooLong")),
  website: z.string(),
})

export type ContactParse =
  | { ok: true; spam: boolean; data: { name: string; email: string; message: string } }
  | { ok: false; error: ContactErrorKey }

export function parseContactInput(input: ContactFormInput): ContactParse {
  // El señuelo se revisa primero: al bot se le responde como si hubiera funcionado
  if (input.website.trim() !== "") {
    return { ok: true, spam: true, data: { name: "", email: "", message: "" } }
  }
  const result = schema.safeParse(input)
  if (!result.success) {
    return { ok: false, error: result.error.issues[0].message as ContactErrorKey }
  }
  const { name, email, message } = result.data
  return { ok: true, spam: false, data: { name, email, message } }
}
