// Claves de mensajes que devuelven las reglas puras. La interfaz las traduce con next-intl;
// acá solo se importa el tipo del archivo de mensajes, sin depender de next-intl.
import type messages from "../../messages/es-UY.json"

type Messages = typeof messages

export type AdminErrorKey = `admin.errors.${keyof Messages["admin"]["errors"] & string}`

export type AuthErrorKey = `auth.errors.${keyof Messages["auth"]["errors"] & string}`

export function adminError<Name extends keyof Messages["admin"]["errors"] & string>(name: Name) {
  return `admin.errors.${name}` as const
}

export type SubmissionErrorKey = `storefront.home.testimonials.submit.errors.${keyof Messages["storefront"]["home"]["testimonials"]["submit"]["errors"] & string}`

export function submissionError<Name extends keyof Messages["storefront"]["home"]["testimonials"]["submit"]["errors"] & string>(name: Name) {
  return `storefront.home.testimonials.submit.errors.${name}` as const
}

export type ContactErrorKey = `storefront.home.contact.errors.${keyof Messages["storefront"]["home"]["contact"]["errors"] & string}`

export function contactError<Name extends keyof Messages["storefront"]["home"]["contact"]["errors"] & string>(name: Name) {
  return `storefront.home.contact.errors.${name}` as const
}
