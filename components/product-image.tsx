"use client"

import { useState } from "react"
import Image, { type ImageProps } from "next/image"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"

/** Imagen de producto con un placeholder de marca si no carga. Requiere un contenedor relative. */
export function ProductImage({ src, alt, className, ...props }: ImageProps) {
  const t = useTranslations("storefront.gallery")
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null)

  if (failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={alt}
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-true-beige p-2"
      >
        <span className="relative block h-1/4 w-3/5">
          <Image src="/images/logo-truejoy.png" alt="" fill className="object-contain" />
        </span>
        <span className="text-center text-xs font-bold text-true-navy">
          {t("imageUnavailable")}
        </span>
      </span>
    )
  }

  return <Image {...props} src={src} alt={alt} className={cn(className)} onError={() => setFailedSrc(src)} />
}
