"use client"

import { useState, type ChangeEvent, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { saveTestimonial } from "@/app/admin/testimonios/actions"
import { ProductImage } from "@/components/product-image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { uploadTestimonialPhoto } from "@/lib/admin/upload-photo"
import { adminError, type AdminErrorKey } from "@/lib/i18n/keys"
import { ACCEPTED_PHOTO_TYPES, validatePhotoFile } from "@/lib/product-rules"
import { MAX_AUTHOR_LENGTH, MAX_QUOTE_LENGTH, type TestimonialErrors } from "@/lib/testimonial-rules"
import type { Testimonial } from "@/lib/types"

export function TestimonialForm({ testimonial }: { testimonial: Testimonial | null }) {
  const router = useRouter()
  const t = useTranslations("admin.testimonials")
  const tError = useTranslations()
  // El id se genera antes de subir la foto: define la carpeta en Storage
  const [id] = useState(() => testimonial?.id ?? crypto.randomUUID())
  const [author, setAuthor] = useState(testimonial?.author ?? "")
  const [quote, setQuote] = useState(testimonial?.quote ?? "")
  const [imageUrl, setImageUrl] = useState(testimonial?.image_url ?? "")
  const [isActive, setIsActive] = useState(testimonial?.is_active ?? true)
  const [errors, setErrors] = useState<TestimonialErrors>({})
  const [formError, setFormError] = useState<AdminErrorKey | null>(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = "" // permite volver a elegir el mismo archivo
    if (!file) return

    const invalid = validatePhotoFile(file, 0)
    setErrors((current) => ({ ...current, imageUrl: invalid ?? undefined }))
    if (invalid) return

    setUploading(true)
    try {
      setImageUrl(await uploadTestimonialPhoto(id, file))
    } catch (uploadError) {
      console.error("Error al subir la imagen:", uploadError)
      setErrors((current) => ({ ...current, imageUrl: adminError("uploadFailed") }))
    }
    setUploading(false)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setErrors({})
    setFormError(null)

    try {
      const result = await saveTestimonial({ id, author, quote, imageUrl, isActive }, testimonial?.updated_at ?? null)
      if (result.ok) {
        toast.success(t("saved"))
        router.push("/admin/testimonios")
        return
      }
      setErrors(result.errors ?? {})
      setFormError(result.message ?? null)
    } catch (saveError) {
      console.error("Error al guardar el testimonio:", saveError)
      setFormError(adminError("testimonialSaveFailed"))
    }
    setSubmitting(false)
  }

  const errorLine = (key: AdminErrorKey | undefined) =>
    key && <p className="text-sm font-semibold text-red-600">{tError(key)}</p>

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="testimonial-author">{t("author")}</Label>
        <Input id="testimonial-author" value={author} maxLength={MAX_AUTHOR_LENGTH} onChange={(event) => setAuthor(event.target.value)} />
        {errorLine(errors.author)}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="testimonial-quote">{t("quote")}</Label>
        <Textarea id="testimonial-quote" rows={8} value={quote} maxLength={MAX_QUOTE_LENGTH} onChange={(event) => setQuote(event.target.value)} />
        <p className="text-xs text-true-gray">{t("quoteHint")}</p>
        {errorLine(errors.quote)}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="testimonial-photo">{uploading ? t("uploading") : t("photo")}</Label>
        {imageUrl && (
          <div className="relative h-32 w-32 overflow-hidden rounded-full bg-true-beige">
            <ProductImage src={imageUrl} alt={t("photoAlt")} fill sizes="128px" className="object-cover" />
          </div>
        )}
        <Input id="testimonial-photo" type="file" accept={ACCEPTED_PHOTO_TYPES.join(",")} onChange={handleFile} disabled={uploading} />
        <p className="text-xs text-true-gray">{t("photoHint")}</p>
        {errorLine(errors.imageUrl)}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Switch id="testimonial-active" checked={isActive} onCheckedChange={setIsActive} />
          <Label htmlFor="testimonial-active">{t("published")}</Label>
        </div>
        <p className="text-xs text-true-gray">{t("isActiveHint")}</p>
      </div>

      {formError && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {tError(formError)}
        </p>
      )}
      {Object.values(errors).some(Boolean) && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {t("fixErrors")}
        </p>
      )}

      <Button type="submit" disabled={submitting || uploading} className="self-start rounded-full bg-true-orange text-white hover:bg-true-orange-hover">
        {submitting ? t("saving") : t("save")}
      </Button>
    </form>
  )
}
