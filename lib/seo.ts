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

/** Moneda de los precios del catálogo (la misma que `formats` en lib/i18n/config.ts) */
const PRICE_CURRENCY = "UYU"

function absoluteUrl(url: string): string {
  if (/^https?:\/\//.test(url)) return url
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`
}

type ProductForJsonLd = Pick<Product, "name" | "slug" | "price" | "stock" | "sku" | "image_url"> & {
  media: { url: string }[]
}

export interface BreadcrumbLabels {
  home: string
  catalog: string
}

/**
 * Ficha de producto + migas de pan. El precio y el stock permiten que Google muestre
 * precio y disponibilidad en el resultado. `description` ya viene sin Markdown.
 */
export function productPageJsonLd(product: ProductForJsonLd, description: string | undefined, labels: BreadcrumbLabels) {
  const url = `${SITE_URL}/productos/${product.slug}`
  const photos = product.media.length > 0 ? product.media.map((photo) => photo.url) : product.image_url ? [product.image_url] : []

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: product.name,
        description,
        url,
        image: photos.length > 0 ? photos.map(absoluteUrl) : undefined,
        sku: product.sku ?? undefined,
        category: "Juegos de mesa",
        brand: { "@type": "Brand", name: SITE_NAME },
        offers: {
          "@type": "Offer",
          url,
          price: product.price,
          priceCurrency: PRICE_CURRENCY,
          availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          seller: { "@id": ORGANIZATION_ID },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: labels.home, item: `${SITE_URL}/` },
          { name: labels.catalog, item: `${SITE_URL}/productos` },
          { name: product.name, item: url },
        ].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, ...crumb })),
      },
    ],
  }
}

/** Serializa para un <script>: escapa `<` así un texto con "</script>" no puede cerrar la etiqueta */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
