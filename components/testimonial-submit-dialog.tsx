"use client"

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { useTranslations } from "next-intl"
import { ImagePlus, X } from "lucide-react"
import { requestTestimonialPhotoUpload, submitTestimonial, type SubmitAuth } from "@/app/testimonial-submission-actions"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { submissionError, type SubmissionErrorKey } from "@/lib/i18n/keys"
import { MAX_AUTHOR_LENGTH, MAX_QUOTE_LENGTH } from "@/lib/testimonial-rules"
import { MAX_EMAIL_LENGTH, parseSubmissionInput, TURNSTILE_ACTION, type SubmissionErrors } from "@/lib/testimonial-submission-rules"
import { prepareTestimonialPhoto, uploadPendingTestimonialPhoto } from "@/lib/testimonial-upload"

type Photo = { blob: Blob; previewUrl: string }
type Status = "idle" | "preparingPhoto" | "sending" | "done"

type TestimonialSubmitDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null: sin clave configurada en producción, el envío queda cerrado. */
  turnstileSiteKey: string | null
}

export function TestimonialSubmitDialog({ open, onOpenChange, turnstileSiteKey }: TestimonialSubmitDialogProps) {
  const t = useTranslations("storefront.home.testimonials.submit")
  const tKey = useTranslations()
  const ids = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [author, setAuthor] = useState("")
  const [quote, setQuote] = useState("")
  const [email, setEmail] = useState("")
  // Sin marcar de entrada y no obligatorio: sin autorización el testimonio se guarda pero no se puede publicar
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState("")
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [status, setStatus] = useState<Status>("idle")
  const [errors, setErrors] = useState<SubmissionErrors>({})
  const [formError, setFormError] = useState<SubmissionErrorKey | null>(null)

  const previewUrl = photo?.previewUrl
  useEffect(() => {
    // Libera la vista previa anterior cuando cambia o al cerrar
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const reset = () => {
    setAuthor("")
    setQuote("")
    setEmail("")
    setConsent(false)
    setWebsite("")
    setPhoto(null)
    setToken(null)
    setStatus("idle")
    setErrors({})
    setFormError(null)
  }

  const handleOpenChange = (next: boolean) => {
    if (!next && status === "sending") return
    if (!next) reset()
    onOpenChange(next)
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = "" // permite volver a elegir el mismo archivo
    if (!file) return

    setFormError(null)
    setStatus("preparingPhoto")
    const prepared = await prepareTestimonialPhoto(file)
    setStatus("idle")
    if (!prepared.ok) {
      setFormError(prepared.message)
      return
    }
    setPhoto({ blob: prepared.blob, previewUrl: URL.createObjectURL(prepared.blob) })
  }

  // El token es de un solo uso: tras cualquier intento fallido hay que resolver otro desafío
  const fail = (message: SubmissionErrorKey) => {
    setFormError(message)
    setStatus("idle")
    setToken(null)
    setResetKey((current) => current + 1)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!token || status !== "idle") return

    setFormError(null)
    const input = { author, quote, email, consent, website }
    const parsed = parseSubmissionInput(input)
    setErrors(parsed.success ? {} : parsed.errors)
    if (!parsed.success) return

    setStatus("sending")
    try {
      let auth: SubmitAuth = { captchaToken: token }
      if (photo) {
        const ticket = await requestTestimonialPhotoUpload(token)
        if (!ticket.ok) return fail(ticket.message)
        if (!(await uploadPendingTestimonialPhoto(ticket.path, photo.blob))) return fail(submissionError("uploadFailed"))
        auth = { photoPath: ticket.path }
      }

      const result = await submitTestimonial(input, auth)
      if (!result.ok) {
        setErrors(result.errors ?? {})
        return fail(result.message ?? submissionError("invalidData"))
      }
      setStatus("done")
    } catch (error) {
      console.error("Error al enviar el testimonio:", error)
      fail(submissionError("failed"))
    }
  }

  const busy = status === "sending" || status === "preparingPhoto"
  const fieldError = (key: SubmissionErrorKey | undefined) => key && <FieldError>{tKey(key)}</FieldError>

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {status === "done" ? (
          <>
            <DialogHeader>
              <DialogTitle>{t("successTitle")}</DialogTitle>
              <DialogDescription>{t("successBody")}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="rounded-full bg-true-orange text-white hover:bg-true-orange-hover"
              >
                {t("close")}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </DialogHeader>

            <Field data-invalid={!!errors.author}>
              <FieldLabel htmlFor={`${ids}-author`}>{t("authorLabel")}</FieldLabel>
              <Input
                id={`${ids}-author`}
                value={author}
                maxLength={MAX_AUTHOR_LENGTH}
                autoComplete="name"
                aria-invalid={!!errors.author}
                onChange={(event) => setAuthor(event.target.value)}
              />
              {fieldError(errors.author)}
            </Field>

            <Field data-invalid={!!errors.quote}>
              <FieldLabel htmlFor={`${ids}-quote`}>{t("quoteLabel")}</FieldLabel>
              <Textarea
                id={`${ids}-quote`}
                rows={6}
                value={quote}
                maxLength={MAX_QUOTE_LENGTH}
                aria-invalid={!!errors.quote}
                onChange={(event) => setQuote(event.target.value)}
              />
              <FieldDescription className="text-right text-xs">
                {t("quoteCounter", { count: quote.length, max: MAX_QUOTE_LENGTH })}
              </FieldDescription>
              {fieldError(errors.quote)}
            </Field>

            <Field>
              <FieldLabel htmlFor={`${ids}-photo`}>{t("photoLabel")}</FieldLabel>
              {photo ? (
                <div className="flex items-center gap-3">
                  <Avatar className="size-20">
                    <AvatarImage src={photo.previewUrl} alt={t("photoPreviewAlt")} className="object-cover" />
                  </Avatar>
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setPhoto(null)}>
                    <X />
                    {t("photoRemove")}
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="self-start"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus />
                  {status === "preparingPhoto" ? t("photoProcessing") : t("photoAdd")}
                </Button>
              )}
              <input ref={fileInputRef} id={`${ids}-photo`} type="file" accept="image/*" className="sr-only" onChange={handleFile} />
              <FieldDescription>{t("photoHint")}</FieldDescription>
            </Field>

            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor={`${ids}-email`}>{t("emailLabel")}</FieldLabel>
              <Input
                id={`${ids}-email`}
                type="email"
                value={email}
                maxLength={MAX_EMAIL_LENGTH}
                autoComplete="email"
                aria-invalid={!!errors.email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <FieldDescription>{t("emailHint")}</FieldDescription>
              {fieldError(errors.email)}
            </Field>

            <Field orientation="horizontal" className="items-start">
              <Checkbox
                id={`${ids}-consent`}
                checked={consent}
                onCheckedChange={(checked) => setConsent(checked === true)}
                className="mt-0.5"
              />
              <FieldLabel htmlFor={`${ids}-consent`} className="font-normal">
                {t("consentLabel")}
              </FieldLabel>
            </Field>

            {/* Señuelo para bots: fuera de pantalla, sin foco y oculto a lectores de pantalla */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            {turnstileSiteKey ? (
              <div className="flex flex-col gap-1">
                <TurnstileWidget siteKey={turnstileSiteKey} action={TURNSTILE_ACTION} onToken={setToken} resetKey={resetKey} />
                <p className="text-xs text-true-gray">{t("captchaHint")}</p>
              </div>
            ) : (
              <FieldError>{tKey(submissionError("captchaUnavailable"))}</FieldError>
            )}

            {formError && <FieldError>{tKey(formError)}</FieldError>}

            <DialogFooter>
              <Button
                type="submit"
                disabled={!token || busy}
                className="rounded-full bg-true-orange text-white hover:bg-true-orange-hover"
              >
                {status === "sending" ? t("sending") : t("submit")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
