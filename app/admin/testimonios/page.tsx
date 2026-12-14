import Link from "next/link"
import { getFormatter, getTranslations } from "next-intl/server"
import { ArrowDown, ArrowUp, ArrowUpDown, Plus } from "lucide-react"
import { TestimonialDeleteButton } from "@/components/admin/testimonial-delete-button"
import { TestimonialSwitch } from "@/components/admin/testimonial-switch"
import { ProductImage } from "@/components/product-image"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { requireAdmin } from "@/lib/admin/require-admin"
import { parseTestimonialSort, testimonialInitials, type TestimonialSort, type TestimonialSortKey } from "@/lib/testimonial-rules"
import { listAdminTestimonials } from "@/lib/testimonials-query"

type SearchParams = Record<string, string | string[] | undefined>

// Al elegir una columna por primera vez: fecha, publicados y autorizados primero
const FIRST_DIRECTION = "desc"

function sortHref(column: TestimonialSortKey, current: TestimonialSort): string {
  const dir = current.sort === column ? (current.dir === "desc" ? "asc" : "desc") : FIRST_DIRECTION
  return `/admin/testimonios?sort=${column}&dir=${dir}`
}

export default async function AdminTestimonialsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin()
  const t = await getTranslations("admin.testimonials")
  const tErrors = await getTranslations("admin.errors")
  const format = await getFormatter()
  const sort = parseTestimonialSort(await searchParams)
  const testimonials = await listAdminTestimonials(sort)

  const sortableHead = (column: TestimonialSortKey, label: string) => {
    const active = sort.sort === column
    const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
    return (
      <TableHead aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
        <Link
          href={sortHref(column, sort)}
          aria-label={t("sortBy", { column: label })}
          className="inline-flex items-center gap-1 hover:text-true-orange"
        >
          {label}
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </TableHead>
    )
  }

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
                {sortableHead("date", t("date"))}
                <TableHead>{t("origin")}</TableHead>
                {sortableHead("consent", t("consent"))}
                {sortableHead("status", t("published"))}
                <TableHead>
                  <span className="sr-only">{t("actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {testimonials.map((testimonial) => (
                <TableRow key={testimonial.id}>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      {testimonial.image_url ? (
                        <div className="relative h-12 w-12 overflow-hidden rounded-full bg-true-beige">
                          <ProductImage src={testimonial.image_url} alt={testimonial.author} fill sizes="48px" className="object-cover" />
                        </div>
                      ) : testimonial.pending_photo_url ? (
                        <div className="relative h-12 w-12 overflow-hidden rounded-full bg-true-beige">
                          <ProductImage src={testimonial.pending_photo_url} alt={testimonial.author} fill sizes="48px" className="object-cover" />
                        </div>
                      ) : (
                        <Avatar className="size-12">
                          <AvatarFallback className="bg-true-beige font-bold text-true-navy">
                            {testimonialInitials(testimonial.author)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      {testimonial.has_pending_photo && !testimonial.image_url && <Badge variant="outline">{t("pendingPhoto")}</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal font-semibold text-true-navy">{testimonial.author}</TableCell>
                  <TableCell>{format.dateTime(new Date(testimonial.created_at), "shortDate")}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{testimonial.source === "web" ? t("originWeb") : t("originPanel")}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={testimonial.publication_consent ? "default" : "destructive"}>
                      {testimonial.publication_consent ? t("consentYes") : t("consentNo")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <TestimonialSwitch
                      id={testimonial.id}
                      checked={testimonial.is_active}
                      label={t("publishedLabel", { author: testimonial.author })}
                      disabledReason={testimonial.publication_consent ? undefined : t("cannotPublish")}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link href={`/admin/testimonios/${testimonial.id}`} className="font-bold text-true-orange hover:underline">
                        {t("edit")}
                      </Link>
                      <TestimonialDeleteButton id={testimonial.id} label={t("deleteLabel", { author: testimonial.author })} />
                    </div>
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
