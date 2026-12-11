import assert from "node:assert/strict"
import { test } from "node:test"
import { DEFAULT_OG_IMAGE, SITE_URL, robotsRules, sitemapEntries } from "../lib/seo.ts"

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
