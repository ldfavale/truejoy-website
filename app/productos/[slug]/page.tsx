import { cache } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getFormatter, getTranslations } from "next-intl/server"
import { ArrowLeft, Play, ShieldCheck, Truck, Check, Sparkles } from "lucide-react"
import { Markdown } from "@/components/markdown"
import { Navbar } from "@/components/navbar"
import { ProductGallery } from "@/components/product-gallery"
import { Footer } from "@/components/footer"
import { metaDescription } from "@/lib/markdown"
import { getPublicProductBySlug } from "@/lib/products-query"
import { formatPrice } from "@/lib/i18n/config"
import { AddToCartButton } from "./add-to-cart-button"
import { WhatsAppProductButton } from "./whatsapp-product-button"

interface ProductPageProps {
  params: Promise<{
    slug: string
  }>
}

// Una sola consulta por request, compartida entre la metadata y la página
const getProduct = cache(getPublicProductBySlug)

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) return {}

  const t = await getTranslations("storefront.product")
  const url = `/productos/${product.slug}`
  const description = metaDescription(product.description)
  return {
    title: t("metadataTitle", { productName: product.name }),
    description,
    alternates: { canonical: url },
    openGraph: {
      title: product.name,
      description,
      url,
      images: product.image_url ? [product.image_url] : undefined,
    },
  }
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await getProduct(slug)

  // No existe o está archivado
  if (!product) {
    notFound()
  }

  const t = await getTranslations("storefront.product")
  const format = await getFormatter()

  const compareAtPrice =
    product.compare_at_price !== null && product.compare_at_price > product.price
      ? product.compare_at_price
      : null

  // Sin filas en product_media se usa la imagen principal
  const photos =
    product.media.length > 0
      ? product.media.map(({ url, alt }) => ({ url, alt }))
      : [{ url: product.image_url || "/images/placeholder.jpg", alt: null }]

  return (
    <div className="min-h-screen bg-true-cream flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Back Button */}
          <Link
            href="/productos"
            className="inline-flex items-center gap-2 text-true-gray hover:text-true-orange transition-colors font-semibold text-sm mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("backToCatalog")}
          </Link>

          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-true-beige-border/50 mb-12">
            {/* Left Column: Gallery and tags */}
            <div className="flex min-w-0 flex-col gap-6">
              <ProductGallery productName={product.name} photos={photos} />

              {/* Badges and tags */}
              <div className="flex flex-wrap gap-2">
                {product.category && (
                  <span className="bg-true-sky text-true-navy text-xs font-bold px-3 py-1.5 rounded-full">
                    {product.category}
                  </span>
                )}
                {product.age_range && (
                  <span className="bg-true-orange/15 text-true-orange-dark text-xs font-bold px-3 py-1.5 rounded-full">
                    {t("ageBadge", { ageRange: product.age_range })}
                  </span>
                )}
              </div>
            </div>

            {/* Right Column: Title, Price, Description, Buy */}
            <div className="flex flex-col justify-between">
              <div>
                <h1 className="text-4xl md:text-5xl font-manjari font-bold text-true-navy mb-4 leading-tight">
                  {product.name}
                </h1>
                
                <p className="flex flex-wrap items-baseline gap-3 mb-6">
                  {compareAtPrice !== null && (
                    <span className="text-xl font-sans font-bold text-true-gray">
                      <span className="sr-only">{t("previousPrice")} </span>
                      <s>{formatPrice(format, compareAtPrice)}</s>
                    </span>
                  )}
                  <span className="text-3xl font-sans font-[1000] text-true-orange-medium">
                    {compareAtPrice !== null && (
                      <span className="sr-only">{t("currentPrice")} </span>
                    )}
                    {formatPrice(format, product.price)}
                  </span>
                </p>

                {/* Stock Status Badge */}
                <div className="mb-6">
                  {product.stock > 0 ? (
                    <div className="inline-flex items-center gap-1.5 text-green-600 bg-green-50 border border-green-200 px-3 py-1 rounded-full text-xs font-bold">
                      <Check className="w-3.5 h-3.5" />
                      {t("inStock", { stock: String(product.stock) })}
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-red-600 bg-red-50 border border-red-200 px-3 py-1 rounded-full text-xs font-bold">
                      {t("outOfStock")}
                    </div>
                  )}
                </div>

                <div className="border-t border-true-neutral my-6"></div>

                {product.description && (
                  <Markdown className="text-true-gray text-base md:text-lg leading-relaxed mb-8">
                    {product.description}
                  </Markdown>
                )}

                {/* Benefits */}
                <div className="flex flex-col gap-3 mb-8">
                  <div className="flex items-center gap-3 text-sm text-true-navy font-semibold">
                    <Truck className="w-5 h-5 text-true-orange" />
                    <span>{t("shipping")}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-true-navy font-semibold">
                    <ShieldCheck className="w-5 h-5 text-true-blue" />
                    <span>{t("securePurchase")}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-true-navy font-semibold">
                    <Sparkles className="w-5 h-5 text-true-orange-medium" />
                    <span>{t("inspired")}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3">
                <AddToCartButton product={product} />
                <WhatsAppProductButton product={product} />
              </div>
            </div>
          </div>

          {/* Video Section if available */}
          {product.tutorial_url && (
            <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-true-beige-border/50">
              <h2 className="text-2xl md:text-3xl font-manjari font-bold text-true-navy mb-6 flex items-center gap-2">
                <Play className="w-6 h-6 text-true-orange fill-true-orange" />
                {t("howToPlay")}
              </h2>
              <div className="aspect-video w-full max-w-4xl mx-auto rounded-2xl overflow-hidden shadow-inner border-2 border-true-beige">
                <iframe
                  src={product.tutorial_url}
                  title={t("videoTitle", { productName: product.name })}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
