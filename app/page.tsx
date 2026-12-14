import { getTranslations } from "next-intl/server"
import { JsonLd } from "@/components/json-ld"
import { homeJsonLd } from "@/lib/seo"
import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { CatalogSection } from "@/components/catalog-section"
import { AboutSection } from "@/components/about-section"
import { TutorialsSection } from "@/components/tutorials-section"
import { GozateSection } from "@/components/gozate-section"
import { ContactSection } from "@/components/contact-section"
import TestimonialCarousel from "@/components/testimonial-carousel"
import { queryProducts } from "@/lib/products-query"
import { HOME_PRODUCTS_QUERY, pickTutorialProducts, TUTORIAL_PRODUCTS_QUERY } from "@/lib/storefront-rules"
import { resolveTurnstileSiteKey } from "@/lib/testimonial-request-rules"
import { listPublicTestimonials } from "@/lib/testimonials-query"

export default async function Home() {
  const tMeta = await getTranslations("common.metadata")
  const [{ products }, { products: featured }, testimonials] = await Promise.all([
    queryProducts(HOME_PRODUCTS_QUERY),
    queryProducts(TUTORIAL_PRODUCTS_QUERY),
    listPublicTestimonials(),
  ])

  return (
    <main>
      <JsonLd data={homeJsonLd(tMeta("description"))} />
      <Navbar />
      <HeroSection />
      <CatalogSection initialProducts={products} />
      <TutorialsSection products={pickTutorialProducts(featured)} />
      <AboutSection />
      <GozateSection />
      {/* Se lee acá, en cada pedido, y no en el build: así la clave puede cambiar sin recompilar */}
      <TestimonialCarousel
        testimonials={testimonials}
        turnstileSiteKey={resolveTurnstileSiteKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY, process.env.NODE_ENV)}
      />
      <ContactSection />
    </main>
  )
}
