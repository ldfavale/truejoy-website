import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { CatalogSection } from "@/components/catalog-section"
import { AboutSection } from "@/components/about-section"
import { TutorialsSection } from "@/components/tutorials-section"
import { GozateSection } from "@/components/gozate-section"
import { ContactSection } from "@/components/contact-section"
import TestimonialCarousel from "@/components/testimonial-carousel"
import { queryProducts } from "@/lib/products-query"
import { HOME_PRODUCTS_QUERY } from "@/lib/storefront-rules"
import { listPublicTestimonials } from "@/lib/testimonials-query"

export default async function Home() {
  const [{ products }, testimonials] = await Promise.all([
    queryProducts(HOME_PRODUCTS_QUERY),
    listPublicTestimonials(),
  ])

  return (
    <main>
      <Navbar />
      <HeroSection />
      <CatalogSection initialProducts={products} />
      <TutorialsSection />
      <AboutSection />
      <GozateSection />
      <TestimonialCarousel testimonials={testimonials} />
      <ContactSection />
    </main>
  )
}
