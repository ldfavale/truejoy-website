import Link from "next/link"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { ArrowLeft } from "lucide-react"
import { TestimonialForm } from "@/components/admin/testimonial-form"
import { requireAdmin } from "@/lib/admin/require-admin"
import { isUuid } from "@/lib/product-rules"
import { getAdminTestimonial } from "@/lib/testimonials-query"

const NEW_TESTIMONIAL_ID = "nuevo"

export default async function AdminTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const t = await getTranslations("admin.testimonials")
  const { id } = await params
  const isNew = id === NEW_TESTIMONIAL_ID
  if (!isNew && !isUuid(id)) notFound()

  const testimonial = isNew ? null : await getAdminTestimonial(id)
  if (!isNew && !testimonial) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/testimonios" className="inline-flex items-center gap-2 text-sm font-semibold text-true-gray hover:text-true-orange">
        <ArrowLeft className="h-4 w-4" />
        {t("back")}
      </Link>
      <h1 className="text-3xl font-bold text-true-navy">{isNew ? t("createTitle") : t("editTitle")}</h1>
      <div className="rounded-3xl border border-true-beige-border bg-white p-6 md:p-8">
        {/* key: cada testimonio tiene su propio estado de formulario */}
        <TestimonialForm key={testimonial?.id ?? NEW_TESTIMONIAL_ID} testimonial={testimonial} />
      </div>
    </div>
  )
}
