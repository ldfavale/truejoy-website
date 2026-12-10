"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { SectionTitle } from "./section-title"
import { Card } from "./card"
import { ScrollReveal } from "./scroll-reveal"

export function AboutSection() {
  const t = useTranslations("storefront.home.about")
  return (
    <section id="sobre-nosotros" className="py-16 md:py-24 bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6" >
        <SectionTitle className="mb-8" bgClass="bg-true-blue-medium">
          {t("title")}
        </SectionTitle>

        <div className="grid grid-cols-1 min-[72rem]:grid-cols-3 gap-6">
          <ScrollReveal variant="slideRight" delay={0.1} className="min-[72rem]:col-span-2">
            <Card className="h-full">
              <p className="font-sans text-base md:text-lg leading-relaxed whitespace-pre-line">
                {t("body")}
              </p>
            </Card>
          </ScrollReveal>

          <ScrollReveal variant="scale" delay={0.25} className="relative rounded-3xl overflow-hidden min-h-[300px] sm:aspect-[3/2] min-[72rem]:aspect-auto min-[72rem]:min-h-full">
            <Image
              src="/images/about-photo.jpg"
              alt={t("photoAlt")}
              fill
              className="object-cover min-[72rem]:hidden"
            />
            {/* Desde 72rem el marco es vertical y alcanza para esta versión: misma foto con más cielo y pasto para que entren los dos globos */}
            <Image
              src="/images/about-photo-tall.jpg"
              alt={t("photoAlt")}
              fill
              className="object-cover hidden min-[72rem]:block"
            />
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
