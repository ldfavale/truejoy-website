"use client"

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ProductImage } from "@/components/product-image"
import { storefrontMessages } from "@/lib/storefront-messages"
import { clampView, INITIAL_VIEW, zoomAt, type ZoomView } from "@/lib/zoom"

const messages = storefrontMessages.gallery
const DOUBLE_CLICK_SCALE = 2.5
const SWIPE_DISTANCE = 60

export interface GalleryPhoto {
  url: string
  alt: string
}

interface Point {
  x: number
  y: number
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Visor con zoom: pellizco, rueda, doble clic y arrastre. */
function ZoomStage({ photo, onSwipe }: { photo: GalleryPhoto; onSwipe: (step: 1 | -1) => void }) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const [view, setView] = useState<ZoomView>(INITIAL_VIEW)
  const pointers = useRef(new Map<number, Point>())
  const swipeStart = useRef<Point | null>(null)

  // Posición relativa al centro del visor
  const toStagePoint = (element: HTMLElement, clientX: number, clientY: number) => {
    const rect = element.getBoundingClientRect()
    return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 }
  }
  const sizeOf = (element: HTMLElement) => ({ width: element.clientWidth, height: element.clientHeight })

  // Listener nativo: React registra wheel como pasivo y no permite frenar el zoom del navegador
  useEffect(() => {
    if (!stage) return
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      // El pellizco del trackpad llega como wheel + ctrlKey, con deltas más chicos
      const speed = event.ctrlKey ? 0.01 : 0.002
      const point = toStagePoint(stage, event.clientX, event.clientY)
      setView((current) =>
        zoomAt(current, current.scale * Math.exp(-event.deltaY * speed), point, sizeOf(stage)),
      )
    }
    stage.addEventListener("wheel", handleWheel, { passive: false })
    return () => stage.removeEventListener("wheel", handleWheel)
  }, [stage])

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    swipeStart.current = pointers.current.size === 1 ? { x: event.clientX, y: event.clientY } : null
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const element = event.currentTarget
    const next = { x: event.clientX, y: event.clientY }
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1]
    pointers.current.set(event.pointerId, next)
    const size = sizeOf(element)

    if (other) {
      const before = distance(previous, other)
      if (before === 0) return
      const ratio = distance(next, other) / before
      const center = midpoint(next, other)
      const point = toStagePoint(element, center.x, center.y)
      setView((current) => zoomAt(current, current.scale * ratio, point, size))
      return
    }

    setView((current) =>
      clampView(
        { ...current, x: current.x + next.x - previous.x, y: current.y + next.y - previous.y },
        size,
      ),
    )
  }

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId)
    const start = swipeStart.current
    swipeStart.current = null
    // Deslizar cambia de foto solo cuando no hay zoom
    if (!start || event.type !== "pointerup" || view.scale > 1) return
    const deltaX = event.clientX - start.x
    if (Math.abs(deltaX) > SWIPE_DISTANCE && Math.abs(deltaX) > Math.abs(event.clientY - start.y)) {
      onSwipe(deltaX < 0 ? 1 : -1)
    }
  }

  return (
    <div
      ref={setStage}
      data-testid="zoom-stage"
      data-scale={view.scale.toFixed(2)}
      className={`relative h-full w-full touch-none select-none overflow-hidden ${
        view.scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onDoubleClick={(event) => {
        const element = event.currentTarget
        const point = toStagePoint(element, event.clientX, event.clientY)
        setView((current) =>
          current.scale > 1 ? INITIAL_VIEW : zoomAt(current, DOUBLE_CLICK_SCALE, point, sizeOf(element)),
        )
      }}
    >
      <div
        className="absolute inset-0"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
      >
        <ProductImage
          src={photo.url}
          alt={photo.alt}
          fill
          sizes="100vw"
          draggable={false}
          className="object-contain"
        />
      </div>
    </div>
  )
}

interface ProductLightboxProps {
  productName: string
  photos: GalleryPhoto[]
  index: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onIndexChange: (index: number) => void
  /** Devuelve el foco a la foto: sin DialogTrigger, Radix no sabe dónde dejarlo. */
  onRestoreFocus: () => void
}

export function ProductLightbox({
  productName,
  photos,
  index,
  open,
  onOpenChange,
  onIndexChange,
  onRestoreFocus,
}: ProductLightboxProps) {
  const hasMany = photos.length > 1
  const go = (step: 1 | -1) => {
    if (hasMany) onIndexChange((index + step + photos.length) % photos.length)
  }
  const photo = photos[index]
  const buttonClass =
    "absolute z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-true-navy transition-colors hover:bg-white cursor-pointer"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="block h-dvh w-screen max-w-none rounded-none border-0 bg-black/95 p-0 sm:max-w-none"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          onRestoreFocus()
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") go(-1)
          if (event.key === "ArrowRight") go(1)
        }}
      >
        <DialogTitle className="sr-only">{messages.lightboxTitle(productName)}</DialogTitle>
        <DialogDescription className="sr-only">{messages.lightboxHint}</DialogDescription>

        {/* key: cada foto arranca sin zoom */}
        <ZoomStage key={`${index}-${photo.url}`} photo={photo} onSwipe={go} />

        <DialogClose className={`${buttonClass} right-4 top-4`} aria-label={messages.close}>
          <X className="h-5 w-5" />
        </DialogClose>

        {hasMany && (
          <>
            <button type="button" className={`${buttonClass} left-3 top-1/2 -translate-y-1/2`} onClick={() => go(-1)} aria-label={messages.previous}>
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" className={`${buttonClass} right-3 top-1/2 -translate-y-1/2`} onClick={() => go(1)} aria-label={messages.next}>
              <ChevronRight className="h-6 w-6" />
            </button>
            <p aria-live="polite" className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-true-navy">
              {index + 1} / {photos.length}
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
