import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { Plus } from "lucide-react"
import { TestimonialSwitch } from "@/components/admin/testimonial-switch"
import { ProductImage } from "@/components/product-image"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { requireAdmin } from "@/lib/admin/require-admin"
import { listAdminTestimonials } from "@/lib/testimonials-query"

export default async function AdminTestimonialsPage() {
  await requireAdmin()
  const t = await getTranslations("admin.testimonials")
  const tErrors = await getTranslations("admin.errors")
  const testimonials = await listAdminTestimonials()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-true-navy">{t("title")}</h1>
        <Button asChild className="rounded-full bg-true-orange text-white hover:bg-true-orange-hover">
          <Link href="/admin/testimonios/nuevo">
            <Plus />
            {t("new")}
          </Link>
        </Button>
      </div>

      {testimonials === null ? (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {tErrors("testimonialsLoadFailed")}
        </p>
      ) : testimonials.length === 0 ? (
        <p className="text-true-gray">{t("empty")}</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-true-beige-border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("photo")}</TableHead>
                <TableHead>{t("author")}</TableHead>
                <TableHead>{t("published")}</TableHead>
                <TableHead>
                  <span className="sr-only">{t("actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {testimonials.map((testimonial) => (
                <TableRow key={testimonial.id}>
                  <TableCell>
                    <div className="relative h-12 w-12 overflow-hidden rounded-full bg-true-beige">
                      {testimonial.image_url && <ProductImage src={testimonial.image_url} alt={testimonial.author} fill sizes="48px" className="object-cover" />}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal font-semibold text-true-navy">{testimonial.author}</TableCell>
                  <TableCell>
                    <TestimonialSwitch
                      id={testimonial.id}
                      checked={testimonial.is_active}
                      label={t("publishedLabel", { author: testimonial.author })}
                    />
                  </TableCell>
                  <TableCell>
                    <Link href={`/admin/testimonios/${testimonial.id}`} className="font-bold text-true-orange hover:underline">
                      {t("edit")}
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
