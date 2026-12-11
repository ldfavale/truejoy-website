"use client"

import { useState, useEffect, useRef } from "react"
import { CloudBackground } from "./cloud-background"
import Image from "next/image"
import { X, Play } from "lucide-react"
import { useTranslations } from "next-intl"
import type { Product } from "@/lib/types"
import { pickActiveCard } from "@/lib/storefront-rules"
import { StaggerContainer, StaggerItem } from "./scroll-reveal"
import { TutorialVideoCard } from "./tutorial-video-card"

const tutorialVariants = ["flip", "scale", "fadeUp", "rotateIn", "slideRight"] as const

const COMING_SOON_VIDEO = "/videos/coming-soon.mp4"

function autoplayUrl(embedUrl: string) {
  return `${embedUrl}?autoplay=1&rel=0`
}

export function TutorialsSection({ products }: { products: Product[] }) {
  const t = useTranslations("storefront.home.tutorials")
  const [selected, setSelected] = useState<Product | null>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [activeCard, setActiveCard] = useState<number | null>(null)

  // Sin mouse, el preview corre al pasar por la tarjeta con el scroll
  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return
    let frame = 0
    const update = () => {
      frame = 0
      const rects = cardRefs.current.map((card) => card?.getBoundingClientRect() ?? { top: 0, bottom: 0 })
      setActiveCard(pickActiveCard(rects, window.innerHeight))
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [])

  // Cerrar modal con tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null)
    }
    if (selected) {
      document.body.style.overflow = "hidden"
      window.addEventListener("keydown", handleKeyDown)
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [selected])

  return (
    <section id="tutoriales" className="relative bg-true-sky overflow-hidden py-20 sm:py-12">
      <CloudBackground />

      <div className="flex justify-center px-4 pt-16 pb-36 sm:pt-12 sm:pb-20 md:pb-28 relative z-10">
        <div className="relative w-[min(92vw,26rem)] sm:w-auto">
          <Image
            src="/images/cloud_beige.png"
            alt=""
            width={500}
            height={250}
            className="w-full sm:w-[400px] lg:w-[500px] h-auto"
            priority
          />
          <h2 className="absolute inset-0 flex items-center justify-center text-6xl leading-none min-[400px]:text-7xl sm:text-7xl md:text-8xl font-manjari font-[1000] tracking-[0] text-white mt-8 sm:mt-6 md:mt-20">
            {t("title")}
          </h2>
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-4 pb-4 sm:pt-0 relative z-10">
        <div className="mx-auto max-w-5xl">
          <StaggerContainer
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-4 md:gap-6"
            stagger={0.1}
          >
            {products.map((product, index) => (
              <StaggerItem
                key={product.id}
                variant={tutorialVariants[index % tutorialVariants.length]}
                className="relative flex w-full flex-col items-center group"
              >
                <div
                  className="w-full"
                  ref={(card) => {
                    cardRefs.current[index] = card
                  }}
                >
                  <TutorialVideoCard
                    poster={product.image_url || "/images/placeholder.jpg"}
                    video={product.tutorial_url ? undefined : COMING_SOON_VIDEO}
                    alt={t("videoTitle", { name: product.name })}
                    active={!selected && activeCard === index}
                    onClick={() => setSelected(product)}
                  />
                </div>
                <button
                  onClick={() => setSelected(product)}
                  className="text-gray-700 group-hover:text-gray-900 transition-colors tracking-[0.08em] font-sans font-bold text-center text-xs mt-3 line-clamp-2 cursor-pointer focus:outline-none"
                >
                  {product.name}
                </button>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>

      {/* ── Modal de Video Tutorial ─────────────────────────────── */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`bg-white rounded-3xl ${selected.tutorial_url ? "max-w-3xl" : "max-w-[min(32rem,70vh)]"} w-full overflow-hidden shadow-2xl relative border border-true-beige-border flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-true-neutral bg-true-cream">
              <div className="flex items-center gap-2">
                <Play className="w-5 h-5 text-true-orange fill-true-orange" />
                <div>
                  <h3 className="font-manjari font-bold text-lg text-true-navy leading-tight">
                    {t("modalTitle", { name: selected.name })}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded-full hover:bg-true-neutral text-true-gray hover:text-true-navy transition-colors cursor-pointer"
                aria-label={t("close")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.tutorial_url ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  src={autoplayUrl(selected.tutorial_url)}
                  title={t("videoTitle", { name: selected.name })}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <video
                src={COMING_SOON_VIDEO}
                aria-label={t("videoTitle", { name: selected.name })}
                className="aspect-square w-full object-contain"
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
        </div>
      )}

      <div className="h-14 mt-16 sm:h-8 sm:mt-8" />
    </section>
  )
}
