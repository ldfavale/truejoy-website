// Reglas puras del envío público de testimonios. Seguras para el navegador: sin node:crypto ni Next.
import { z } from "zod"
import { submissionError, type SubmissionErrorKey } from "./i18n/keys.ts"
import { MAX_AUTHOR_LENGTH, MAX_QUOTE_LENGTH } from "./testimonial-rules.ts"

// Acción de Turnstile: el servidor exige que el desafío se haya resuelto con esta misma
export const TURNSTILE_ACTION = "testimonial"
export const MAX_EMAIL_LENGTH = 254
export const MAX_INPUT_PHOTO_BYTES = 15 * 1024 * 1024
export const MAX_OUTPUT_PHOTO_BYTES = 3 * 1024 * 1024
export const MAX_PHOTO_SIDE = 1600

const submissionSchema = z.object({
  author: z
    .string()
    .trim()
    .min(1, submissionError("authorRequired"))
    .max(MAX_AUTHOR_LENGTH, submissionError("authorTooLong")),
  quote: z
    .string()
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(1, submissionError("quoteRequired"))
        .max(MAX_QUOTE_LENGTH, submissionError("quoteTooLong")),
    ),
  // Vacío = sin email
  email: z
    .string()
    .nullish()
    .transform((value) => (value ?? "").trim() || null)
    .pipe(z.email(submissionError("emailInvalid")).max(MAX_EMAIL_LENGTH, submissionError("emailInvalid")).nullable()),
  consent: z.boolean(submissionError("invalidData")),
  // Señuelo para bots: una persona nunca lo ve ni lo llena
  website: z.string().max(0, submissionError("invalidData")).optional(),
})

export type SubmissionInput = z.input<typeof submissionSchema>
export type SubmissionField = "author" | "quote" | "email" | "consent"
export type SubmissionErrors = Partial<Record<SubmissionField, SubmissionErrorKey>>
export type SubmissionData = { author: string; quote: string; email: string | null; consent: boolean }

export function parseSubmissionInput(
  input: unknown,
): { success: true; data: SubmissionData } | { success: false; errors: SubmissionErrors } {
  const parsed = submissionSchema.safeParse(input)
  if (parsed.success) {
    const { author, quote, email, consent } = parsed.data
    return { success: true, data: { author, quote, email, consent } }
  }

  const errors: SubmissionErrors = {}
  for (const issue of parsed.error.issues) {
    const field = (issue.path[0] ?? "author") as SubmissionField
    errors[field] ??= issue.message as SubmissionErrorKey
  }
  return { success: false, errors }
}

/** El campo señuelo viene lleno: es un bot. */
export function isHoneypotFilled(input: unknown): boolean {
  if (typeof input !== "object" || input === null) return false
  const value = (input as { website?: unknown }).website
  return typeof value === "string" && value.length > 0
}

/** Mide la foto final: el lado más largo no pasa de `max`, sin agrandar nunca. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}
