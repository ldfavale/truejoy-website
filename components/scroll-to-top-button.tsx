"use client"

import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"
import { useTranslations } from "next-intl"
import { scrollTopBehavior, shouldShowScrollTop } from "@/lib/storefront-rules"

/** Botón flotante para volver al inicio de la página; aparece tras bajar una pantalla. */
export function ScrollToTopButton() {
  const t = useTranslations("storefront.catalog")
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const update = () => setVisible(shouldShowScrollTop(window.scrollY, window.innerHeight))
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  if (!visible) return null

  const goTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: scrollTopBehavior(reduced) })
  }

  // z-30: queda por debajo del overlay (z-40) y del panel (z-50) del carrito
  return (
    <button
      type="button"
      onClick={goTop}
      aria-label={t("scrollTop")}
      className="fixed bottom-6 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-true-orange text-white shadow-lg transition-colors hover:bg-true-orange-hover cursor-pointer sm:right-6"
    >
      <ArrowUp className="h-6 w-6" />
    </button>
  )
}
