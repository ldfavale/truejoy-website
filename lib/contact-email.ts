// Arma y envía el mail de contacto con la API REST de Resend (sin SDK). Sin dependencias de Next.
import { LOCALE } from "./i18n/config.ts"

const RESEND_URL = "https://api.resend.com/emails"
// Dominio verificado en Resend: permite entregar a cualquier casilla
const FROM = "Truejoy <contacto@truejoyhome.com>"

export type ContactMessage = { name: string; email: string; message: string }

export type ContactEmail = {
  from: string
  to: string[]
  reply_to: string
  subject: string
  text: string
}

// Solo texto plano: el contenido del visitante nunca se interpreta como HTML
export function buildContactEmail(input: ContactMessage, to: string, now: Date): ContactEmail {
  const date = new Intl.DateTimeFormat(LOCALE, {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "America/Montevideo",
  }).format(now)

  return {
    from: FROM,
    to: [to],
    reply_to: input.email,
    // Un salto de línea en el nombre inyectaría encabezados: se aplana
    subject: `Nuevo mensaje de contacto — ${input.name.replace(/\s+/g, " ")}`,
    text: [`Nombre: ${input.name}`, `Email: ${input.email}`, `Fecha: ${date}`, "", input.message].join("\n"),
  }
}

type Env = { RESEND_API_KEY?: string; CONTACT_TO_EMAIL?: string }

// Lanza si falta la configuración o Resend responde con error; quien llama lo registra
export async function sendContactEmail(
  input: ContactMessage,
  env: Env,
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<void> {
  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    throw new Error("Falta RESEND_API_KEY o CONTACT_TO_EMAIL")
  }
  const response = await fetchImpl(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(buildContactEmail(input, env.CONTACT_TO_EMAIL, now)),
  })
  if (!response.ok) {
    throw new Error(`Resend respondió ${response.status}: ${await response.text()}`)
  }
}
