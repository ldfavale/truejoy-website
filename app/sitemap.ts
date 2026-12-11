import type { MetadataRoute } from "next"
import { queryProducts } from "@/lib/products-query"
import { sitemapEntries } from "@/lib/seo"

// El catálogo cambia desde el panel: no se genera en el build
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const params = { sort: "name-asc" as const, limit: 48 }
  const first = await queryProducts(params)
  const products = [...first.products]
  for (let page = 2; page <= first.totalPages; page++) {
    products.push(...(await queryProducts({ ...params, page })).products)
  }
  return sitemapEntries(products)
}
