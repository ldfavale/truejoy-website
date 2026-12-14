"use server"

import { headers } from "next/headers"
import { submissionError, type SubmissionErrorKey } from "@/lib/i18n/keys"
import { createClient } from "@/lib/supabase/server"
import {
  clientIpFromHeaders,
  hashClientIp,
  isPendingPhotoPath,
  isValidTurnstileResult,
  requestHostname,
  resolveTurnstileSecret,
} from "@/lib/testimonial-request-rules"
import { isHoneypotFilled, parseSubmissionInput, TURNSTILE_ACTION, type SubmissionErrors } from "@/lib/testimonial-submission-rules"

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
const TURNSTILE_TIMEOUT_MS = 10_000
const TOKEN_MAX_LENGTH = 2048

export type UploadRequestResult = { ok: true; path: string } | { ok: false; message: SubmissionErrorKey }
export type SubmitResult = { ok: true } | { ok: false; message?: SubmissionErrorKey; errors?: SubmissionErrors }
export type SubmitAuth = { captchaToken: string } | { photoPath: string }

type RequestContext = { ipHash: string; ip: string; hostname: string | null; secret: string }

/** null = el servidor no está configurado (falta el secreto): se cierra, nunca se improvisa uno. */
async function requestContext(): Promise<RequestContext | null> {
  const secret = process.env.TESTIMONIAL_SUBMIT_SECRET
  if (!secret) {
    console.error("Falta TESTIMONIAL_SUBMIT_SECRET: los envíos de testimonios están cerrados")
    return null
  }
  const requestHeaders = await headers()
  const ip = clientIpFromHeaders(requestHeaders.get("x-forwarded-for"), requestHeaders.get("x-real-ip"))
  const hostname = requestHostname(requestHeaders.get("x-forwarded-host"), requestHeaders.get("host"))
  return { ip, ipHash: hashClientIp(ip, secret), hostname, secret }
}

async function verifyTurnstile(token: unknown, context: RequestContext): Promise<SubmissionErrorKey | null> {
  const secret = resolveTurnstileSecret(process.env.TURNSTILE_SECRET_KEY, process.env.NODE_ENV)
  if (!secret) {
    console.error("Falta TURNSTILE_SECRET_KEY: los envíos de testimonios están cerrados")
    return submissionError("captchaUnavailable")
  }
  if (typeof token !== "string" || token.length === 0 || token.length > TOKEN_MAX_LENGTH) {
    return submissionError("captchaFailed")
  }

  const body = new URLSearchParams({ secret, response: token })
  if (context.ip !== "unknown") body.set("remoteip", context.ip)

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    })
    if (!response.ok) {
      console.error("Turnstile respondió con error HTTP:", response.status)
      return submissionError("captchaUnavailable")
    }
    return isValidTurnstileResult(await response.json(), TURNSTILE_ACTION, context.hostname, process.env.NODE_ENV)
      ? null
      : submissionError("captchaFailed")
  } catch (error) {
    console.error("No se pudo verificar Turnstile:", error instanceof Error ? error.message : error)
    return submissionError("captchaUnavailable")
  }
}

// El mensaje de la base puede traer datos del envío: solo se registra el código
function rpcFailure(label: string, error: { code?: string }): SubmissionErrorKey {
  console.error(label, error.code)
  return error.code === "PT429" ? submissionError("rateLimited") : submissionError("failed")
}

/** Paso previo a subir la foto: verifica el captcha y pide un ticket de un solo uso. */
export async function requestTestimonialPhotoUpload(captchaToken: string): Promise<UploadRequestResult> {
  const context = await requestContext()
  if (!context) return { ok: false, message: submissionError("captchaUnavailable") }

  const captchaError = await verifyTurnstile(captchaToken, context)
  if (captchaError) return { ok: false, message: captchaError }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("issue_testimonial_upload_ticket", {
    p_secret: context.secret,
    p_ip_hash: context.ipHash,
  })
  if (error) return { ok: false, message: rpcFailure("Falló el ticket de subida:", error) }
  if (!isPendingPhotoPath(data)) {
    console.error("El ticket de subida devolvió una ruta inesperada")
    return { ok: false, message: submissionError("failed") }
  }
  return { ok: true, path: data }
}

/** Con foto, el ticket ya prueba el captcha; sin foto se verifica acá. */
export async function submitTestimonial(input: unknown, auth: SubmitAuth): Promise<SubmitResult> {
  // Un bot que llenó el señuelo cree que salió bien y no inserta nada
  if (isHoneypotFilled(input)) return { ok: true }

  const parsed = parseSubmissionInput(input)
  if (!parsed.success) return { ok: false, errors: parsed.errors }

  // auth viene del navegador: se revisa la forma antes de usarlo
  const photoPath = typeof auth === "object" && auth !== null && "photoPath" in auth ? auth.photoPath : null
  if (photoPath !== null && !isPendingPhotoPath(photoPath)) return { ok: false, message: submissionError("invalidData") }

  const context = await requestContext()
  if (!context) return { ok: false, message: submissionError("captchaUnavailable") }

  if (photoPath === null) {
    const token = typeof auth === "object" && auth !== null && "captchaToken" in auth ? auth.captchaToken : null
    const captchaError = await verifyTurnstile(token, context)
    if (captchaError) return { ok: false, message: captchaError }
  }

  const { author, quote, email, consent } = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.rpc("submit_testimonial", {
    p_secret: context.secret,
    p_ip_hash: context.ipHash,
    p_author: author,
    p_quote: quote,
    p_email: email,
    p_consent: consent,
    p_photo_path: photoPath,
  })
  if (error) return { ok: false, message: rpcFailure("Falló el envío del testimonio:", error) }
  return { ok: true }
}
