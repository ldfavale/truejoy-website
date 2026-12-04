"use client"

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { ProductImage } from "@/components/product-image"
import { ProductLightbox } from "@/components/product-lightbox"
import { customPhotoAlt } from "@/lib/product-rules"
import { hoverOrigin } from "@/lib/zoom"
import { cn } from "@/lib/utils"

const HOVER_SCALE = 2.2

// Con mouse no se arrastra: el puntero queda para el zoom y se navega con flechas o miniaturas
const CAROUSEL_OPTIONS = {
  watchDrag: (_api: unknown, event: MouseEvent | TouchEvent) => event.type !== "mousedown",
}

/** Foto principal con lupa al pasar el mouse. */
function HoverZoomPhoto({ url, alt, priority }: { url: string; alt: string; priority: boolean }) {
  const [origin, setOrigin] = useState<string | null>(null)

  const track = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.pointerType !== "mouse") return
    setOrigin(hoverOrigin(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY))
  }

  return (
    <span
      className="absolute inset-0 block overflow-hidden"
      onPointerEnter={track}
      onPointerMove={track}
      onPointerLeave={() => setOrigin(null)}
    >
      <span
        data-testid="hover-zoom"
        data-zoomed={origin !== null}
        className="absolute inset-0 block transition-transform duration-150"
        style={origin ? { transform: `scale(${HOVER_SCALE})`, transformOrigin: origin } : undefined}
      >
        <ProductImage
          src={url}
          alt={alt}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
      </span>
    </span>
  )
}

interface ProductGalleryProps {
  productName: string
  photos: { url: string; alt: string | null }[]
}

export function ProductGallery({ productName, photos }: ProductGalleryProps) {
  const t = useTranslations("storefront.gallery")
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const slideRefs = useRef<(HTMLButtonElement | null)[]>([])

  const items = photos.map((photo, index) => ({
    url: photo.url,
    alt: customPhotoAlt(photo.alt) ?? t("photoAlt", { productName, position: index + 1, total: photos.length }),
  }))
  const hasMany = items.length > 1

  useEffect(() => {
    if (!api) return
    const handleSelect = () => setSelected(api.selectedScrollSnap())
    api.on("select", handleSelect)
    return () => {
      api.off("select", handleSelect)
    }
  }, [api])

  // En el lightbox se navega sin animación para que el carrusel quede en la misma foto al cerrar
  const selectFromLightbox = (index: number) => {
    setSelected(index)
    api?.scrollTo(index, true)
  }

  const arrowClass =
    "absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-true-navy shadow-sm transition-colors hover:bg-white hover:text-true-orange md:flex cursor-pointer"

  return (
    <div className="flex flex-col gap-4">
      {/* En móvil la foto ocupa todo el ancho de la tarjeta (contrarresta su padding) */}
      <div className="relative -mx-4 -mt-4 sm:-mx-8 sm:-mt-8 md:mx-0 md:mt-0">
        <Carousel
          setApi={setApi}
          opts={CAROUSEL_OPTIONS}
          className="overflow-hidden rounded-t-3xl border-0 bg-true-beige md:rounded-2xl md:border md:border-true-beige-border"
        >
          <CarouselContent className="ml-0">
            {items.map((photo, index) => (
              <CarouselItem key={photo.url} className="pl-0">
                <button
                  ref={(element) => {
                    slideRefs.current[index] = element
                  }}
                  type="button"
                  className="relative block aspect-square w-full cursor-zoom-in"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={t("openLightbox", { alt: photo.alt })}
                  tabIndex={index === selected ? 0 : -1}
                  aria-hidden={index !== selected}
                >
                  <HoverZoomPhoto url={photo.url} alt={photo.alt} priority={index === 0} />
                </button>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        {hasMany && (
          <>
            <button type="button" className={`${arrowClass} left-3`} onClick={() => api?.scrollPrev()} disabled={selected === 0} aria-label={t("previous")}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" className={`${arrowClass} right-3`} onClick={() => api?.scrollNext()} disabled={selected === items.length - 1} aria-label={t("next")}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {hasMany && (
        <>
          {/* Mobile: puntos */}
          <div className="flex justify-center md:hidden" data-testid="gallery-dots">
            {items.map((photo, index) => (
              <button
                key={photo.url}
                type="button"
                className="flex h-8 w-6 items-center justify-center cursor-pointer"
                onClick={() => api?.scrollTo(index)}
                aria-label={t("goTo", { position: index + 1 })}
                aria-current={index === selected}
              >
                <span className={cn("h-2 rounded-full transition-all", index === selected ? "w-5 bg-true-orange" : "w-2 bg-true-beige-border")} />
              </button>
            ))}
          </div>

          {/* Desktop: miniaturas */}
          <div className="hidden grid-cols-4 gap-3 md:grid lg:grid-cols-5" data-testid="gallery-thumbnails">
            {items.map((photo, index) => (
              <button
                key={photo.url}
                type="button"
                className={cn(
                  "relative aspect-square overflow-hidden rounded-xl border-2 bg-true-beige transition-colors cursor-pointer",
                  index === selected ? "border-true-orange" : "border-transparent hover:border-true-beige-border",
                )}
                onClick={() => api?.scrollTo(index)}
                aria-label={t("goTo", { position: index + 1 })}
                aria-current={index === selected}
              >
                <ProductImage src={photo.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        </>
      )}

      <ProductLightbox
        productName={productName}
        photos={items}
        index={Math.min(selected, items.length - 1)}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        onIndexChange={selectFromLightbox}
        // preventScroll: el foco no tiene que mover el carrusel
        onRestoreFocus={() => slideRefs.current[selected]?.focus({ preventScroll: true })}
      />
    </div>
  )
}
