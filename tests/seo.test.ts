import assert from "node:assert/strict"
import { test } from "node:test"
import {
  DEFAULT_OG_IMAGE,
  INSTAGRAM_URL,
  SITE_URL,
  homeJsonLd,
  organizationJsonLd,
  productPageJsonLd,
  robotsRules,
  serializeJsonLd,
  sitemapEntries,
  websiteJsonLd,
} from "../lib/seo.ts"

test("sitemap lists the public pages and one absolute URL per product", () => {
  const entries = sitemapEntries([{ slug: "quien-soy", updated_at: "2026-12-01T10:00:00Z" }])

  assert.deepEqual(entries, [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/productos` },
    { url: `${SITE_URL}/productos/quien-soy`, lastModified: "2026-12-01T10:00:00Z" },
  ])
})

test("sitemap keeps the public pages when there are no products", () => {
  assert.equal(sitemapEntries([]).length, 2)
})

test("robots hides private pages, keeps the catalog API crawlable and links the sitemap", () => {
  assert.deepEqual(robotsRules(), {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/perfil"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  })
})

test("the default Open Graph image has the recommended size", () => {
  assert.equal(DEFAULT_OG_IMAGE.url, "/images/og.png")
  assert.equal(DEFAULT_OG_IMAGE.width, 1200)
  assert.equal(DEFAULT_OG_IMAGE.height, 630)
})

test("home structured data identifies the brand, its place and its Instagram", () => {
  const organization = organizationJsonLd("Descripción")
  const website = websiteJsonLd()

  assert.equal(organization["@type"], "OnlineStore")
  assert.equal(organization.name, "True Joy")
  assert.equal(organization.url, SITE_URL)
  assert.equal(organization.description, "Descripción")
  assert.equal(organization.address.addressLocality, "Maldonado")
  assert.equal(organization.address.addressCountry, "UY")
  assert.deepEqual(organization.sameAs, [INSTAGRAM_URL])
  assert.deepEqual(website.publisher, { "@id": organization["@id"] })
  assert.deepEqual(homeJsonLd("Descripción")["@graph"], [organization, website])
})

test("serialized JSON-LD cannot close the script tag", () => {
  const json = serializeJsonLd({ name: "</script><script>alert(1)</script>" })

  assert.equal(json.includes("<"), false)
  assert.equal(JSON.parse(json).name, "</script><script>alert(1)</script>")
})

const labels = { home: "Inicio", catalog: "Catálogo" }
const baseProduct = {
  name: "Quién soy",
  slug: "quien-soy",
  price: 990,
  stock: 3,
  sku: "QS-1",
  image_url: "/images/products/quien-soy.jpg",
  media: [],
}

test("product structured data carries price in UYU, availability and absolute images", () => {
  const [product] = productPageJsonLd(baseProduct, "Un juego", labels)["@graph"]

  assert.equal(product["@type"], "Product")
  assert.equal(product.name, "Quién soy")
  assert.equal(product.sku, "QS-1")
  assert.deepEqual(product.image, [`${SITE_URL}/images/products/quien-soy.jpg`])
  assert.equal(product.offers?.price, 990)
  assert.equal(product.offers?.priceCurrency, "UYU")
  assert.equal(product.offers?.availability, "https://schema.org/InStock")
})

test("product without stock is out of stock and gallery photos win over the main image", () => {
  const [product] = productPageJsonLd(
    { ...baseProduct, stock: 0, media: [{ url: "https://cdn.example.com/a.jpg" }, { url: "/b.jpg" }] },
    undefined,
    labels,
  )["@graph"]

  assert.equal(product.offers?.availability, "https://schema.org/OutOfStock")
  assert.deepEqual(product.image, ["https://cdn.example.com/a.jpg", `${SITE_URL}/b.jpg`])
  assert.equal(product.description, undefined)
})

test("breadcrumbs go home, catalog, product with 1-based positions", () => {
  const [, breadcrumbs] = productPageJsonLd(baseProduct, undefined, labels)["@graph"]

  assert.deepEqual(
    breadcrumbs.itemListElement?.map(({ position, name, item }) => [position, name, item]),
    [
      [1, "Inicio", `${SITE_URL}/`],
      [2, "Catálogo", `${SITE_URL}/productos`],
      [3, "Quién soy", `${SITE_URL}/productos/quien-soy`],
    ],
  )
})
