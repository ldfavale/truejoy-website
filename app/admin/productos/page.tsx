import Link from "next/link"
import { getFormatter, getTranslations } from "next-intl/server"
import { Plus } from "lucide-react"
import { AdminSearch } from "@/components/admin/admin-search"
import { NameCell } from "@/components/admin/name-cell"
import { QuickSwitch } from "@/components/admin/quick-switch"
import { StockCell } from "@/components/admin/stock-cell"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ADMIN_STATUSES, adminListHref, canTogglePublished, parseAdminStatus } from "@/lib/admin/list-rules"
import { requireAdmin } from "@/lib/admin/require-admin"
import { queryAdminProducts } from "@/lib/products-query"
import { formatPrice } from "@/lib/i18n/config"
import { cn } from "@/lib/utils"

interface AdminProductsPageProps {
  searchParams: Promise<{ q?: string | string[]; estado?: string | string[] }>
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  await requireAdmin()
  const t = await getTranslations("admin.list")
  const tErrors = await getTranslations("admin.errors")
  const format = await getFormatter()
  const { q, estado } = await searchParams
  const search = typeof q === "string" ? q : ""
  const status = parseAdminStatus(estado)
  const products = await queryAdminProducts(search, status)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-true-navy">{t("title")}</h1>
        <Button asChild className="rounded-full bg-true-orange text-white hover:bg-true-orange-hover">
          <Link href="/admin/productos/nuevo">
            <Plus />
            {t("newProduct")}
          </Link>
        </Button>
      </div>

      {/* La búsqueda queda en la URL y se aplica mientras se escribe */}
      <AdminSearch search={search} status={status} />

      <nav aria-label={t("statusFilterLabel")} className="flex flex-wrap gap-2">
        {ADMIN_STATUSES.map((option) => (
          <Link
            key={option}
            href={adminListHref(search, option)}
            aria-current={option === status ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-bold transition-colors",
              option === status
                ? "border-true-orange bg-true-orange text-white"
                : "border-true-beige-border bg-white text-true-gray hover:text-true-orange",
            )}
          >
            {t(`statusFilters.${option}`)}
          </Link>
        ))}
      </nav>

      {products === null ? (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {tErrors("loadFailed")}
        </p>
      ) : products.length === 0 ? (
        <p className="text-true-gray">{t("empty")}</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-true-beige-border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead>{t("price")}</TableHead>
                <TableHead>{t("stock")}</TableHead>
                <TableHead>{t("published")}</TableHead>
                <TableHead>{t("featured")}</TableHead>
                <TableHead>
                  <span className="sr-only">{t("actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="whitespace-normal font-semibold text-true-navy">
                    <NameCell productId={product.id} name={product.name} />
                  </TableCell>
                  <TableCell>{formatPrice(format, product.price)}</TableCell>
                  <TableCell>
                    <StockCell productId={product.id} stock={product.stock} label={t("stockLabel", { productName: product.name })} />
                  </TableCell>
                  <TableCell>
                    <QuickSwitch
                      productId={product.id}
                      field="is_active"
                      checked={product.is_active}
                      label={t("publishedLabel", { productName: product.name })}
                      disabledReason={canTogglePublished(product) ? undefined : t("publishNeedsPhoto")}
                    />
                  </TableCell>
                  <TableCell>
                    <QuickSwitch
                      productId={product.id}
                      field="featured"
                      checked={product.featured}
                      label={t("featuredLabel", { productName: product.name })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-4">
                      <a
                        href={`/productos/${product.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-true-gray hover:text-true-orange hover:underline"
                      >
                        {t("viewInStore")}
                      </a>
                      <Link href={`/admin/productos/${product.id}`} className="font-bold text-true-orange hover:underline">
                        {t("edit")}
                      </Link>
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
