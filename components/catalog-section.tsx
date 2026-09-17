"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { Plus, ArrowRight } from "lucide-react"
import { StaggerContainer, StaggerItem } from "./scroll-reveal"
import { CloudTitle } from "./cloud-title"
import { Product } from "@/lib/types"

const ageCardVariants = ["rotateIn", "bounce", "slideLeft"] as const
const gameCardVariants = ["scale", "pop", "fadeUp", "rotateIn", "wobble"] as const

const ageCategories = [
  {
    range: "2 - 5",
    label: "Años",
    bgColor: "bg-true-light-gray",
  },
  {
    range: "6 - 12",
    label: "Años",
    bgColor: "bg-true-blue",
  },
  {
    range: "12 - 120",
    label: "Años",
    bgColor: "bg-true-sky",
    textColor: "text-true-gray",
  },
]

// Lista hardcodeada de los 4 juegos destacados en portada
const FEATURED_GAMES = [
  {
    name: "El juego del saber bíblico",
    image: "/images/game-2.jpg",
    keywords: ["saber bíblico", "saber biblico", "saber"],
  },
  {
    name: "Quién Soy",
    image: "/images/products/quien-soy.jpg",
    keywords: ["quién soy", "quien soy"],
  },
  {
    name: "PregunTA-TE-TI",
    image: "/images/game-5.jpg",
    keywords: ["pregunta-te-ti", "preguntateti", "tateti", "pregunta"],
  },
  {
    name: "¿Recuerdas? Rey David",
    image: "/images/products/recuerdas-rey-david.jpg",
    keywords: ["rey david", "david"],
  },
]

interface CatalogSectionProps {
  initialProducts?: Product[]
}

export function CatalogSection({ initialProducts = [] }: CatalogSectionProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [isLoading, setIsLoading] = useState(initialProducts.length === 0)

  useEffect(() => {
    if (initialProducts.length > 0) {
      setProducts(initialProducts)
      setIsLoading(false)
      return
    }

    let isMounted = true
    async function loadProducts() {
      try {
        const res = await fetch("/api/products?limit=20")
        if (res.ok) {
          const data = await res.json()
          if (isMounted) {
            setProducts(data.products || [])
          }
        }
      } catch (err) {
        console.warn("No se pudieron cargar productos en la portada:", err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadProducts()
    return () => {
      isMounted = false
    }
  }, [initialProducts])

  // Obtener los 4 juegos mapeados con su ID real si existen en la BD
  const featuredItems = FEATURED_GAMES.map((item) => {
    const matchedProduct = products.find((p) =>
      item.keywords.some((k) => p.name.toLowerCase().includes(k))
    )

    return {
      name: item.name,
      image_url: item.image,
      href: matchedProduct ? `/productos/${matchedProduct.id}` : "/productos",
    }
  })

  return (
    <section id="catalogo" className="bg-true-beige">
      <CloudTitle title="Catálogo" />

      {/* Age Categories Section */}
      <div className="px-6 py-8">
        <div className="mx-auto max-w-5xl flex flex-col gap-6 md:gap-8">
          {/* Age Cards */}
          <StaggerContainer className="flex flex-col sm:flex-row gap-4 md:gap-6 w-full" stagger={0.15}>
            {ageCategories.map((cat, i) => (
              <StaggerItem
                key={cat.range}
                variant={ageCardVariants[i % ageCardVariants.length]}
                className="flex-1 w-full"
              >
                <Link
                  href={`/productos?age=${encodeURIComponent(cat.range)}`}
                  className={`${cat.bgColor} ${cat.textColor || "text-white"} rounded-2xl p-6 md:p-8 text-center relative cursor-pointer hover:scale-105 transition-transform h-full block`}
                >
                  <button className="absolute top-3 right-3 w-6 h-6 rounded-full bg-white/30 flex items-center justify-center pointer-events-none">
                    <Plus className="w-4 h-4" />
                  </button>
                  <p className="text-4xl md:text-5xl font-bold leading-none mt-4 font-tt-milks">{cat.range}</p>
                  <p className="text-3xl mt-1 font-manjari font-[1000] tracking-[0.005em]">{cat.label}</p>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>

          {/* Para toda la familia banner */}
          <StaggerContainer stagger={0.15} delayChildren={0.2}>
            <StaggerItem variant="bounce">
              <Link
                href={`/productos?category=${encodeURIComponent("Juegos Familiares")}`}
                className="bg-true-orange rounded-2xl md:rounded-3xl p-6 sm:p-8 md:p-12 relative w-full cursor-pointer hover:scale-[1.02] transition-transform block"
              >
                <button className="absolute top-3 right-3 sm:top-4 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/30 flex items-center justify-center text-white pointer-events-none">
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <p className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white font-tt-milks text-center leading-none mt-2 sm:mt-0">
                  Para toda la familia
                </p>
              </Link>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </div>

      <div className="px-6 py-12">
        <div className="mx-auto max-w-5xl">
          <StaggerContainer
            className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6"
            stagger={0.08}
            delayChildren={0.05}
          >
            {/* Los 4 juegos destacados */}
            {featuredItems.map((game, index) => (
              <StaggerItem
                key={game.name}
                variant={gameCardVariants[index % gameCardVariants.length]}
                className="flex w-full flex-col items-center group"
              >
                <Link
                  href={game.href}
                  className="w-full flex flex-col items-center"
                >
                  <div className="relative w-full aspect-square bg-true-beige rounded-2xl overflow-hidden shadow-sm group-hover:shadow-md transition-shadow">
                    <Image
                      src={game.image_url || "/images/placeholder.jpg"}
                      alt={game.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <p className="text-white font-sans font-bold tracking-[0.05em] text-sm mt-3 text-center group-hover:text-true-orange transition-colors line-clamp-2">
                    {game.name}
                  </p>
                </Link>
              </StaggerItem>
            ))}

            {/* Quinto elemento: Botón Ver todos */}
            <StaggerItem
              variant="pop"
              className="flex w-full flex-col items-center group"
            >
              <Link
                href="/productos"
                className="w-full flex flex-col items-center h-full"
              >
                <div className="relative w-full aspect-square bg-true-blue hover:bg-true-blue-medium text-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col items-center justify-center p-4 text-center cursor-pointer group-hover:scale-105">
                  <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center mb-2 group-hover:bg-white/30 transition-colors">
                    <ArrowRight className="w-6 h-6 text-white transition-transform group-hover:translate-x-1" />
                  </div>
                  <span className="font-tt-milks text-2xl sm:text-3xl text-white leading-tight">
                    Ver todos
                  </span>
                </div>
                <p className="text-white font-sans font-bold tracking-[0.05em] text-sm mt-3 text-center group-hover:text-true-orange transition-colors">
                  Catálogo
                </p>
              </Link>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </div>
    </section>
  )
}
