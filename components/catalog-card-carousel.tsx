"use client"

import { useEffect, useState, type PointerEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { ProductImage } from "@/components/product-image"
import { catalogPhotos, customPhotoAlt } from "@/lib/product-rules"
import type { CatalogProduct } from "@/lib/types"
import { cn } from "@/lib/utils"

const CAROUSEL_OPTIONS = { loop: false }

// Los controles no deben llegar al onClick de la tarjeta, que navega al detalle
const stopCardNavigation = {
  onPointerDown: (event: PointerEvent) => event.stopPropagation(),
}

const ARROW_CLASS =
  "absolute top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-true-navy shadow-sm transition-opacity hover:bg-white hover:text-true-orange disabled:pointer-events-none disabled:opacity-0 md:flex md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 cursor-pointer"

interface CatalogCardCarouselProps {
  product: Pick<CatalogProduct, "name" | "image_url" | "media">
  /** Superposiciones de la tarjeta (insignia, botón de video) */
  children?: React.ReactNode
}

/** Fotos del producto dentro de la tarjeta del catálogo. Clic en la foto navega; flechas y puntos no. */
export function CatalogCardCarousel({ product, children }: CatalogCardCarouselProps) {
  const t = useTranslations("storefront.catalog")
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)

  const photos = catalogPhotos(product).map((photo, index, all) => ({
    url: photo.url,
    alt:
      customPhotoAlt(photo.alt) ??
      (all.length > 1
        ? t("photoAlt", { productName: product.name, position: index + 1, total: all.length })
        : product.name),
  }))
  const hasMany = photos.length > 1

  useEffect(() => {
    if (!api) return
    const handleSelect = () => setSelected(api.selectedScrollSnap())
    api.on("select", handleSelect)
    return () => {
      api.off("select", handleSelect)
    }
  }, [api])

  const images = photos.map((photo, index) => (
    <div key={photo.url} className="relative aspect-square w-full">
      <ProductImage
        src={photo.url}
        alt={photo.alt}
        fill
        loading={index === 0 ? undefined : "lazy"}
        sizes="(max-width: 768px) 100vw, 25vw"
        className="object-cover"
      />
    </div>
  ))

  if (!hasMany) {
    return (
      <div className="relative aspect-square w-full bg-true-beige-light border-b border-true-neutral/50 overflow-hidden">
        {images}
        {children}
      </div>
    )
  }

  return (
    <div className="relative aspect-square w-full bg-true-beige-light border-b border-true-neutral/50 overflow-hidden">
      <Carousel setApi={setApi} opts={CAROUSEL_OPTIONS} className="h-full">
        <CarouselContent className="ml-0">
          {images.map((image, index) => (
            <CarouselItem key={photos[index].url} className="pl-0">
              {image}
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <button
        type="button"
        {...stopCardNavigation}
        onClick={(event) => {
          event.stopPropagation()
          api?.scrollPrev()
        }}
        disabled={selected === 0}
        className={cn(ARROW_CLASS, "left-2")}
        aria-label={t("previousPhoto")}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        {...stopCardNavigation}
        onClick={(event) => {
          event.stopPropagation()
          api?.scrollNext()
        }}
        disabled={selected === photos.length - 1}
        className={cn(ARROW_CLASS, "right-2")}
        aria-label={t("nextPhoto")}
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="absolute inset-x-0 bottom-1 z-10 flex justify-center" data-testid="catalog-card-dots">
        {photos.map((photo, index) => (
          <button
            key={photo.url}
            type="button"
            {...stopCardNavigation}
            onClick={(event) => {
              event.stopPropagation()
              api?.scrollTo(index)
            }}
            className="flex h-6 w-5 items-center justify-center cursor-pointer"
            aria-label={t("goToPhoto", { position: index + 1 })}
            aria-current={index === selected}
          >
            <span
              className={cn(
                "h-1.5 rounded-full shadow-sm transition-all",
                index === selected ? "w-4 bg-true-orange" : "w-1.5 bg-white/90",
              )}
            />
          </button>
        ))}
      </div>

      {children}
    </div>
  )
}
