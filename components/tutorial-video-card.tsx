"use client"

import Image from "next/image"
import { useRef, useState, useEffect, type PointerEvent } from "react"
import { Play } from "lucide-react"

type TutorialVideoCardProps = {
  poster: string
  /** Sin video, la tarjeta queda en la imagen */
  video?: string
  alt: string
  /** Reproduce el preview sin mouse (pantallas táctiles) */
  active?: boolean
  onClick?: () => void
}

export function TutorialVideoCard({ poster, video, alt, active = false, onClick }: TutorialVideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  // El poster solo se retira cuando el video realmente corre (el navegador puede bloquear el autoplay)
  const [isPlaying, setIsPlaying] = useState(false)
  const shouldPlay = isHovered || active

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    // Estrictamente silenciado para permitir autoplay en navegadores modernos
    el.muted = true
    el.defaultMuted = true
    if (!shouldPlay) {
      el.pause()
      el.currentTime = 0
      return
    }
    el.play()?.catch(() => {
      // Autoplay silenciado seguro
    })
  }, [shouldPlay])

  // En táctiles el hover emulado queda pegado: solo cuenta el mouse
  const handlePointer = (hovered: boolean) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") setIsHovered(hovered)
  }

  return (
    <div
      className="relative w-full aspect-square bg-white rounded-2xl overflow-hidden cursor-pointer transition-transform duration-300 ease-out hover:scale-105 hover:z-20 shadow-sm hover:shadow-lg group/card"
      onPointerEnter={handlePointer(true)}
      onPointerLeave={handlePointer(false)}
      onClick={onClick}
    >
      {/* Clean Video Element (sin controles, sin UI de YouTube, en bucle continuo y silenciado) */}
      {video && (
        <video
          ref={videoRef}
          src={video}
          muted
          loop
          playsInline
          preload="auto"
          onPlaying={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className={`absolute inset-0 z-10 size-full object-cover transition-opacity duration-300 ${
            isPlaying ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Poster Image (se desvanece suavemente al hacer hover tanto por CSS como por estado) */}
      <div
        className={`absolute inset-0 z-20 transition-opacity duration-300 pointer-events-none ${
          isPlaying ? "opacity-0" : "opacity-100"
        }`}
      >
        <Image
          src={poster}
          alt={alt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
          className="object-cover"
        />
      </div>

      {/* Botón de Play Central (desaparece inmediatamente al hacer hover vía CSS y estado) */}
      <div
        className={`absolute inset-0 z-30 flex items-center justify-center transition-all duration-300 pointer-events-none ${
          isHovered || isPlaying ? "opacity-0 scale-90" : "opacity-100 scale-100"
        }`}
      >
        <div className="w-11 h-11 rounded-full bg-true-orange text-white flex items-center justify-center shadow-lg transition-transform duration-300 group-hover/card:scale-110">
          <Play className="w-5 h-5 fill-white ml-0.5" />
        </div>
      </div>
    </div>
  )
}
