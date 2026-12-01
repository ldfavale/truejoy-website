"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { useRef } from "react"

export function GozateSection() {
  const t = useTranslations("storefront.home.gozate")
  const ref = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const imageScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.12, 1, 1.08])

  return (
    <section ref={ref} className="relative w-full h-[400px] md:h-[500px] overflow-hidden">
      <motion.div
        className="absolute inset-0"
        style={{ scale: reducedMotion ? 1 : imageScale }}
      >
        <Image
          src="/images/gozate.png"
          alt={t("imageAlt")}
          fill
          className="object-cover"
        />
      </motion.div>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-7xl md:text-8xl lg:text-9xl font-tt-milks text-white drop-shadow-lg leading-none">
            {t("lineOne")}
          </h2>
          <h2 className="text-7xl md:text-8xl lg:text-9xl font-tt-milks text-white drop-shadow-lg leading-none mt-2">
            {t("lineTwo")}
          </h2>
        </div>
      </div>
    </section>
  )
}
