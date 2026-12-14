import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getFormatter, getTranslations } from "next-intl/server"
import { ArrowLeft } from "lucide-react"
import { TestimonialForm } from "@/components/admin/testimonial-form"
import { requireAdmin } from "@/lib/admin/require-admin"
import { PENDING_PHOTOS_BUCKET } from "@/lib/admin/testimonial-photo"
import { isUuid } from "@/lib/product-rules"
import { createClient } from "@/lib/supabase/server"
import { getAdminTestimonial, getTestimonialContact } from "@/lib/testimonials-query"

const NEW_TESTIMONIAL_ID = "nuevo"
const SIGNED_URL_SECONDS = 600

export default async function AdminTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const t = await getTranslations("admin.testimonials")
  const format = await getFormatter()
  const { id } = await params
  const isNew = id === NEW_TESTIMONIAL_ID
  if (!isNew && !isUuid(id)) notFound()

  const testimonial = isNew ? null : await getAdminTestimonial(id)
  if (!isNew && !testimonial) notFound()

  const isWeb = testimonial?.source === "web"
  const contact = isWeb ? await getTestimonialContact(id) : null
  // La foto enviada es privada: se muestra con un link firmado de corta duración
  const pendingPath = !testimonial?.image_url ? contact?.pending_photo_path : null
  let pendingPhotoUrl: string | null = null
  if (pendingPath) {
    const supabase = await createClient()
    const { data, error } = await supabase.storage.from(PENDING_PHOTOS_BUCKET).createSignedUrl(pendingPath, SIGNED_URL_SECONDS)
    if (error) console.error("No se pudo firmar la foto pendiente:", error.message)
    pendingPhotoUrl = data?.signedUrl ?? null
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/testimonios" className="inline-flex items-center gap-2 text-sm font-semibold text-true-gray hover:text-true-orange">
        <ArrowLeft className="h-4 w-4" />
        {t("back")}
      </Link>
      <h1 className="text-3xl font-bold text-true-navy">{isNew ? t("createTitle") : t("editTitle")}</h1>

      {testimonial && isWeb && (
        <section className="flex flex-col gap-3 rounded-3xl border border-true-beige-border bg-true-beige/40 p-6 text-sm text-true-navy">
          <h2 className="text-lg font-bold">{t("submission")}</h2>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
            <dt className="font-semibold">{t("receivedAt")}</dt>
            <dd>{format.dateTime(new Date(testimonial.created_at), "longDateTime")}</dd>
            <dt className="font-semibold">{t("origin")}</dt>
            <dd>{t("originWeb")}</dd>
            <dt className="font-semibold">{t("email")}</dt>
            <dd>
              {contact?.email ? (
                <a href={`mailto:${contact.email}`} className="font-bold text-true-orange hover:underline">
                  {contact.email}
                </a>
              ) : (
                t("emailNone")
              )}
            </dd>
            <dt className="font-semibold">{t("consent")}</dt>
            <dd className={testimonial.publication_consent ? undefined : "font-semibold text-red-600"}>
              {testimonial.publication_consent ? t("consentGiven") : t("consentNotGiven")}
            </dd>
          </dl>
          {pendingPath && (
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold">{t("pendingPhotoTitle")}</h3>
              {pendingPhotoUrl ? (
                <Image
                  src={pendingPhotoUrl}
                  alt={t("pendingPhotoAlt")}
                  width={160}
                  height={160}
                  unoptimized
                  className="h-40 w-40 rounded-2xl object-cover"
                />
              ) : (
                <p role="alert" className="font-semibold text-red-600">
                  {t("pendingPhotoUnavailable")}
                </p>
              )}
              <p className="text-xs text-true-gray">{t("pendingPhotoNote")}</p>
            </div>
          )}
        </section>
      )}

      <div className="rounded-3xl border border-true-beige-border bg-white p-6 md:p-8">
        {/* key: cada testimonio tiene su propio estado de formulario */}
        <TestimonialForm key={testimonial?.id ?? NEW_TESTIMONIAL_ID} testimonial={testimonial} deleteRedirectTo="/admin/testimonios" />
      </div>
    </div>
  )
}
