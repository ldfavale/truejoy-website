// Reglas de SEO: URL pública, sitemap, robots e imagen para compartir. Sin dependencias de Next en runtime.
import type { MetadataRoute } from "next"
import { LOCALE } from "./i18n/config.ts"
import type { Product } from "./types.ts"

/** Dominio canónico: www redirige acá */
export const SITE_URL = "https://truejoyhome.com"
export const SITE_NAME = "True Joy"

export const DEFAULT_OG_IMAGE = { url: "/images/og.png", width: 1200, height: 630, alt: SITE_NAME }

/** Next reemplaza `openGraph` entero en cada segmento: quien lo defina tiene que repetir esto */
export const SITE_OPEN_GRAPH = {
  type: "website" as const,
  siteName: SITE_NAME,
  locale: LOCALE.replace("-", "_"),
}

export function sitemapEntries(products: Pick<Product, "slug" | "updated_at">[]): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/productos` },
    ...products.map((product) => ({
      url: `${SITE_URL}/productos/${product.slug}`,
      lastModified: product.updated_at,
    })),
  ]
}

export function robotsRules(): MetadataRoute.Robots {
  // /api queda abierto: el catálogo lo consulta desde el navegador y Google lo necesita para renderizar
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/perfil"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
