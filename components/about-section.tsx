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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <ScrollReveal variant="slideRight" delay={0.1} className="md:col-span-2">
            <Card className="h-full">
              <p className="font-sans text-base md:text-lg leading-relaxed whitespace-pre-line">
                {t("body")}
              </p>
            </Card>
          </ScrollReveal>

          <ScrollReveal variant="scale" delay={0.25} className="relative rounded-3xl overflow-hidden min-h-[300px] md:min-h-full">
            <Image
              src="/images/about-photo.jpg"
              alt={t("photoAlt")}
              fill
              className="object-cover md:hidden"
            />
            {/* Marco vertical: misma foto con más cielo y pasto para que entren los dos globos */}
            <Image
              src="/images/about-photo-tall.jpg"
              alt={t("photoAlt")}
              fill
              className="object-cover hidden md:block"
            />
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
