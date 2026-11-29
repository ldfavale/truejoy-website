import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { ProductForm } from "@/components/admin/product-form"
import { adminMessages } from "@/lib/admin/messages"
import { requireAdmin } from "@/lib/admin/require-admin"
import { isUuid } from "@/lib/product-rules"
import { getAdminProduct, listAdminCategories } from "@/lib/products-query"

const messages = adminMessages.form
const NEW_PRODUCT_ID = "nuevo"

interface AdminProductPageProps {
  params: Promise<{ id: string }>
}

export default async function AdminProductPage({ params }: AdminProductPageProps) {
  await requireAdmin()
  const { id } = await params
  const isNew = id === NEW_PRODUCT_ID
  if (!isNew && !isUuid(id)) notFound()

  const [product, categories] = await Promise.all([
    isNew ? null : getAdminProduct(id),
    listAdminCategories(),
  ])
  if (!isNew && !product) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/productos" className="inline-flex items-center gap-2 text-sm font-semibold text-true-gray hover:text-true-orange">
        <ArrowLeft className="h-4 w-4" />
        {messages.back}
      </Link>
      <h1 className="text-3xl font-bold text-true-navy">{isNew ? messages.createTitle : messages.editTitle}</h1>
      <div className="rounded-3xl border border-true-beige-border bg-white p-6 md:p-8">
        {/* key: cada producto tiene su propio estado de formulario */}
        <ProductForm key={product?.id ?? NEW_PRODUCT_ID} product={product} categories={categories} />
      </div>
    </div>
  )
}
