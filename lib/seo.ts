// Reglas de SEO: URL pública, sitemap, robots e imagen para compartir. Sin dependencias de Next en runtime.
import type { MetadataRoute } from "next"
import { LOCALE } from "./i18n/config.ts"
import type { Product } from "./types.ts"
import { WHATSAPP_PHONE } from "./whatsapp.ts"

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

export const INSTAGRAM_URL = "https://www.instagram.com/truejoyproject"

const ORGANIZATION_ID = `${SITE_URL}/#organization`

/**
 * Datos estructurados de la marca. Le dicen a Google quién es True Joy
 * (tienda de Maldonado, Uruguay) para no confundirla con otras marcas de nombre parecido.
 */
export function organizationJsonLd(description: string) {
  return {
    "@type": "OnlineStore",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: "TrueJoy",
    url: SITE_URL,
    description,
    logo: `${SITE_URL}/images/logo-truejoy.png`,
    image: `${SITE_URL}${DEFAULT_OG_IMAGE.url}`,
    telephone: `+${WHATSAPP_PHONE}`,
    address: { "@type": "PostalAddress", addressLocality: "Maldonado", addressCountry: "UY" },
    areaServed: { "@type": "Country", name: "Uruguay" },
    sameAs: [INSTAGRAM_URL],
  }
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: LOCALE,
    publisher: { "@id": ORGANIZATION_ID },
  }
}

/** Marca y sitio en un solo bloque, para la home */
export function homeJsonLd(description: string) {
  return { "@context": "https://schema.org", "@graph": [organizationJsonLd(description), websiteJsonLd()] }
}

/** Serializa para un <script>: escapa `<` así un texto con "</script>" no puede cerrar la etiqueta */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
