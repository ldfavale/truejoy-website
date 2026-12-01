import Link from "next/link"
import { Plus } from "lucide-react"
import { NameCell } from "@/components/admin/name-cell"
import { QuickSwitch } from "@/components/admin/quick-switch"
import { StockCell } from "@/components/admin/stock-cell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ADMIN_STATUSES, adminListHref, canTogglePublished, parseAdminStatus } from "@/lib/admin/list-rules"
import { adminMessages } from "@/lib/admin/messages"
import { requireAdmin } from "@/lib/admin/require-admin"
import { queryAdminProducts } from "@/lib/products-query"
import { cn, formatPrice } from "@/lib/utils"

const messages = adminMessages.list

interface AdminProductsPageProps {
  searchParams: Promise<{ q?: string | string[]; estado?: string | string[] }>
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  await requireAdmin()
  const { q, estado } = await searchParams
  const search = typeof q === "string" ? q : ""
  const status = parseAdminStatus(estado)
  const products = await queryAdminProducts(search, status)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-true-navy">{messages.title}</h1>
        <Button asChild className="rounded-full bg-true-orange text-white hover:bg-true-orange-hover">
          <Link href="/admin/productos/nuevo">
            <Plus />
            {messages.newProduct}
          </Link>
        </Button>
      </div>

      {/* Formulario GET: la búsqueda queda en la URL */}
      <form className="flex gap-2" role="search">
        {status !== "todos" && <input type="hidden" name="estado" value={status} />}
        <Input
          type="search"
          name="q"
          defaultValue={search}
          key={search}
          placeholder={messages.searchPlaceholder}
          aria-label={messages.searchPlaceholder}
          className="bg-white"
        />
        <Button type="submit" variant="outline">
          {messages.search}
        </Button>
      </form>

      <nav aria-label={messages.statusFilterLabel} className="flex flex-wrap gap-2">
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
            {messages.statusFilters[option]}
          </Link>
        ))}
      </nav>

      {products === null ? (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {adminMessages.errors.loadFailed}
        </p>
      ) : products.length === 0 ? (
        <p className="text-true-gray">{messages.empty}</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-true-beige-border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{messages.name}</TableHead>
                <TableHead>{messages.price}</TableHead>
                <TableHead>{messages.stock}</TableHead>
                <TableHead>{messages.published}</TableHead>
                <TableHead>{messages.featured}</TableHead>
                <TableHead>
                  <span className="sr-only">{messages.actions}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="whitespace-normal font-semibold text-true-navy">
                    <NameCell productId={product.id} name={product.name} />
                  </TableCell>
                  <TableCell>{formatPrice(product.price)}</TableCell>
                  <TableCell>
                    <StockCell productId={product.id} stock={product.stock} label={messages.stockLabel(product.name)} />
                  </TableCell>
                  <TableCell>
                    <QuickSwitch
                      productId={product.id}
                      field="is_active"
                      checked={product.is_active}
                      label={messages.publishedLabel(product.name)}
                      disabledReason={canTogglePublished(product) ? undefined : messages.publishNeedsPhoto}
                    />
                  </TableCell>
                  <TableCell>
                    <QuickSwitch
                      productId={product.id}
                      field="featured"
                      checked={product.featured}
                      label={messages.featuredLabel(product.name)}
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
                        {messages.viewInStore}
                      </a>
                      <Link href={`/admin/productos/${product.id}`} className="font-bold text-true-orange hover:underline">
                        {messages.edit}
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
