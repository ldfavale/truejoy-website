"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { ScrollReveal } from "./scroll-reveal"

export function HeroSection() {
  const t = useTranslations("storefront.home.hero")
  return (
    <section className="relative w-full bg-gradient-to-tr from-true-orange-light via-true-orange to-true-orange-dark py-24 md:py-36 overflow-hidden md:flex md:min-h-[min(calc(100svh-4.5rem),900px)] md:flex-col md:justify-center">
      {/* 4.5rem = alto del header sin scroll */}
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center">
          <div className="inline-flex flex-col md:flex-row items-center justify-center gap-10 md:gap-14 overflow-visible">
            <ScrollReveal
              variant="slideRight"
              mode="mount"
              delay={0.15}
              className="flex items-center justify-center text-center"
            >
              <div className="relative inline-block">
                <blockquote className="m-0">
                  {/* Celular: 3 líneas parejas. Escritorio: 2 líneas, cortando después de "es" */}
                  <p className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl text-white font-tt-milks leading-tight">
                    {t("quoteLead")}
                    <span className="hidden md:inline"> {t("quoteIs")}</span>
                  </p>
                  <p className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl text-white font-tt-milks leading-tight">
                    <span className="md:hidden">{t("quoteIs")} </span>
                    {t("quoteGood")}
                    <span className="hidden md:inline"> {t("quoteEnd")}</span>
                  </p>
                  <p className="text-4xl text-white font-tt-milks leading-tight md:hidden">{t("quoteEnd")}</p>
                </blockquote>
                <ScrollReveal
                  variant="fadeUp"
                  mode="mount"
                  delay={0.45}
                  className="pointer-events-none absolute left-1/2 top-full mt-2 w-max -translate-x-1/2"
                >
                  <p className="text-sm md:text-base tracking-[0.3em] text-white uppercase whitespace-nowrap">
                    {t("quoteSource")}
                  </p>
                </ScrollReveal>
              </div>
            </ScrollReveal>

            <ScrollReveal
              variant="pop"
              mode="mount"
              delay={0.35}
              className="flex shrink-0 items-center justify-center"
            >
              <Image
                src="/images/logo-truejoy.png"
                alt={t("logoAlt")}
                width={300}
                height={300}
                className="w-48 h-48 md:w-64 md:h-64 lg:w-72 lg:h-72 object-contain"
                priority
              />
            </ScrollReveal>
          </div>
        </div>
      </div>

      <ScrollReveal
        variant="blur"
        mode="mount"
        delay={0.55}
        className="pointer-events-none absolute bottom-6 left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 md:bottom-8"
      >
        {/* h1 de la home: en celular se corta en 2 líneas parejas, en escritorio va en una */}
        <h1 className="text-center text-base font-bold uppercase tracking-[0.12em] text-white font-sans md:whitespace-nowrap md:text-xl md:tracking-[0.2em]">
          {t("taglineStart")} <br className="md:hidden" />
          {t("taglineEnd")}
        </h1>
      </ScrollReveal>
    </section>
  )
}
