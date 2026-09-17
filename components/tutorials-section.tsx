"use client"

import { useState, useEffect } from "react"
import { CloudBackground } from "./cloud-background"
import Image from "next/image"
import { X, Play, Info } from "lucide-react"
import { StaggerContainer, StaggerItem } from "./scroll-reveal"
import { TutorialVideoCard } from "./tutorial-video-card"

const tutorialVariants = ["flip", "scale", "fadeUp", "rotateIn", "slideRight"] as const

interface TutorialItem {
  name: string
  poster: string
  previewVideo: string
  youtubeId: string
  alt: string
  gameDescription: string
}

const tutorials: TutorialItem[] = [
  {
    name: "Luz, Biblia, Acción",
    poster: "/images/products/luz-biblia-accion.jpg",
    previewVideo: "/videos/preview-1.mp4",
    youtubeId: "YelNpnXzk9U",
    alt: "Tutorial Luz, Biblia, Acción",
    gameDescription: "Juego de mímica y equipo con historias bíblicas",
  },
  {
    name: "¿Quién Soy? Biblia",
    poster: "/images/products/quien-soy.jpg",
    previewVideo: "/videos/preview-2.mp4",
    youtubeId: "7iiE-cE03So",
    alt: "Tutorial ¿Quién Soy?",
    gameDescription: "Deducción rápida de personajes bíblicos",
  },
  {
    name: "¿Recuerdas? Noé",
    poster: "/images/products/recuerdas-arca-de-noe.jpg",
    previewVideo: "/videos/preview-3.mp4",
    youtubeId: "W2i8z7l7xHc",
    alt: "Tutorial El Arca de Noé",
    gameDescription: "Memoria visual y atención para primera infancia",
  },
  {
    name: "¿Recuerdas? Ester",
    poster: "/images/products/recuerdas-reina-ester.jpg",
    previewVideo: "/videos/preview-4.mp4",
    youtubeId: "TpGIZSUScmU",
    alt: "Tutorial La Reina Ester",
    gameDescription: "Juego didáctico y formativo en familia",
  },
  {
    name: "¿Recuerdas? David",
    poster: "/images/products/recuerdas-rey-david.jpg",
    previewVideo: "/videos/preview-5.mp4",
    youtubeId: "I_9SXK-NCjY",
    alt: "Tutorial El Rey David",
    gameDescription: "Concentración y valores bíblicos para niños",
  },
]

export function TutorialsSection() {
  const [selectedTutorial, setSelectedTutorial] = useState<TutorialItem | null>(null)

  // Cerrar modal con tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedTutorial(null)
    }
    if (selectedTutorial) {
      document.body.style.overflow = "hidden"
      window.addEventListener("keydown", handleKeyDown)
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [selectedTutorial])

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
          <h2 className="absolute inset-0 flex items-center justify-center text-8xl leading-none sm:text-7xl md:text-8xl font-manjari font-[1000] tracking-[0] text-white mt-8 sm:mt-6 md:mt-20">
            Tutoriales
          </h2>
        </div>
      </div>

      <div className="px-6 pt-4 pb-4 sm:pt-0 relative z-10">
        <div className="mx-auto max-w-5xl">
          <StaggerContainer
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-10 sm:gap-4 md:gap-6"
            stagger={0.1}
          >
            {tutorials.map((tutorial, index) => (
              <StaggerItem
                key={index}
                variant={tutorialVariants[index % tutorialVariants.length]}
                className="relative flex w-full flex-col items-center group"
              >
                <TutorialVideoCard
                  poster={tutorial.poster}
                  video={tutorial.previewVideo}
                  alt={tutorial.alt}
                  onClick={() => setSelectedTutorial(tutorial)}
                />
                <button
                  onClick={() => setSelectedTutorial(tutorial)}
                  className="text-gray-700 group-hover:text-gray-900 transition-colors tracking-[0.08em] font-sans font-bold text-center text-xs mt-3 line-clamp-1 cursor-pointer focus:outline-none"
                >
                  {tutorial.name}
                </button>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>

      {/* ── Modal de Video Tutorial de YouTube ─────────────────────────────── */}
      {selectedTutorial && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTutorial(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl relative border border-true-beige-border flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-true-neutral bg-true-cream">
              <div className="flex items-center gap-2">
                <Play className="w-5 h-5 text-true-orange fill-true-orange" />
                <div>
                  <h3 className="font-manjari font-bold text-lg text-true-navy leading-tight">
                    Tutorial: {selectedTutorial.name}
                  </h3>
                  <p className="text-xs text-true-gray">
                    {selectedTutorial.gameDescription}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTutorial(null)}
                className="p-2 rounded-full hover:bg-true-neutral text-true-gray hover:text-true-navy transition-colors cursor-pointer"
                aria-label="Cerrar tutorial"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Reproductor de YouTube */}
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${selectedTutorial.youtubeId}?autoplay=1&rel=0`}
                title={`Tutorial de ${selectedTutorial.name}`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Banner de aclaración de muestra para portfolio */}
            <div className="px-6 py-3.5 bg-blue-50/80 border-t border-blue-100 flex items-center gap-2.5 text-xs text-blue-900 font-medium">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                <strong>Demostración para Portfolio:</strong> Este video es un tutorial de muestra en YouTube. El video tutorial oficial de True Joy estará disponible muy pronto.
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="h-14 mt-16 sm:h-8 sm:mt-8" />
    </section>
  )
}
