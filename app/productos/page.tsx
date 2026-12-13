import { Metadata } from "next"
import { Suspense } from "react"
import { getTranslations } from "next-intl/server"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { CatalogPageClient } from "@/components/catalog-page-client"
import { CatalogProductSkeleton } from "@/components/catalog-product-skeleton"
import { CloudTitle } from "@/components/cloud-title"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("storefront.catalog.metadata")
  return { title: t("title"), description: t("description") }
}

export default async function ProductosPage() {
  const t = await getTranslations("storefront.catalog")

  return (
    <div className="min-h-screen bg-true-beige-light flex flex-col">
      <Navbar />

      <main className="flex-1">
        <div className="bg-true-beige py-4 px-6 text-center border-b border-true-beige-border/30 relative overflow-hidden">
          <CloudTitle title={t("title")} as="h1" />
        </div>

        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6">
              <CatalogProductSkeleton count={12} />
            </div>
          }
        >
          <CatalogPageClient />
        </Suspense>
      </main>

      <Footer />
    </div>
  )
}
