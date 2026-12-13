import assert from "node:assert/strict"
import { test } from "node:test"
import {
  DEFAULT_OG_IMAGE,
  INSTAGRAM_URL,
  SITE_URL,
  homeJsonLd,
  organizationJsonLd,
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
