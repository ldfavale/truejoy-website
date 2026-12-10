"use client"

import Image from "next/image"
import { useCallback, useRef, useState, useEffect } from "react"
import { Play } from "lucide-react"

type TutorialVideoCardProps = {
  poster: string
  /** Sin video, la tarjeta queda en la imagen */
  video?: string
  alt: string
  onClick?: () => void
}

export function TutorialVideoCard({ poster, video, alt, onClick }: TutorialVideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isHovered, setIsHovered] = useState(false)

  // Asegurar que el elemento DOM del video esté estrictamente silenciado para permitir autoplay en navegadores modernos
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = true
      videoRef.current.defaultMuted = true
    }
  }, [])

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true)
    const el = videoRef.current
    if (el) {
      el.muted = true
      el.currentTime = 0
      const promise = el.play()
      if (promise !== undefined) {
        promise.catch(() => {
          // Autoplay silenciado seguro
        })
      }
    }
  }, [])

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false)
    const el = videoRef.current
    if (el) {
      el.pause()
      el.currentTime = 0
    }
  }, [])

  return (
    <div
      className="relative w-full aspect-square bg-true-beige rounded-2xl overflow-hidden cursor-pointer transition-transform duration-300 ease-out hover:scale-105 hover:z-20 shadow-sm hover:shadow-lg group/card"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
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
          className={`absolute inset-0 z-10 size-full object-cover transition-opacity duration-300 ${
            isHovered ? "opacity-100" : "opacity-0"
          } group-hover/card:opacity-100`}
        />
      )}

      {/* Poster Image (se desvanece suavemente al hacer hover tanto por CSS como por estado) */}
      <div
        className={`absolute inset-0 z-20 transition-opacity duration-300 pointer-events-none ${
          video && isHovered ? "opacity-0" : "opacity-100"
        } ${video ? "group-hover/card:opacity-0" : ""}`}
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
          isHovered ? "opacity-0 scale-90" : "opacity-100 scale-100 bg-black/20"
        } group-hover/card:opacity-0 group-hover/card:scale-90 group-hover/card:bg-transparent`}
      >
        <div className="w-11 h-11 rounded-full bg-true-orange text-white flex items-center justify-center shadow-lg transition-transform duration-300 group-hover/card:scale-110">
          <Play className="w-5 h-5 fill-white ml-0.5" />
        </div>
      </div>
    </div>
  )
}


