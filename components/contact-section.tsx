"use client"

import { useState } from "react"
import { Mail, MapPin, Instagram, Loader2, Send } from "lucide-react"
import { toast } from "sonner"
import { ScrollReveal, StaggerContainer, StaggerItem } from "./scroll-reveal"

export function ContactSection() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Por favor completa todos los campos")
      return
    }

    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      toast.success("¡Mensaje enviado con éxito! ✉️", {
        description: `Gracias ${name}, nos pondremos en contacto a ${email} a la brevedad.`,
        duration: 5000,
      })
      setName("")
      setEmail("")
      setMessage("")
    }, 800)
  }

  return (
    <footer id="contacto" className="py-16 bg-true-blue text-white">
      <div className="mx-auto max-w-6xl px-6">
        <ScrollReveal variant="fadeDown" className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-sans tracking-[0.2em]">
            CONTACTO
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <ScrollReveal variant="slideRight" delay={0.1}>
            <p className="text-lg leading-relaxed text-white/90 mb-8">
              Nos encantaría saber de ti. Si tienes preguntas sobre nuestros juegos o quieres colaborar con nosotros, no dudes en escribirnos.
            </p>

            <StaggerContainer className="flex flex-col gap-6" stagger={0.14}>
              <StaggerItem variant="fadeUp">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">Email</p>
                    <a href="mailto:truejoyproject@gmail.com" className="text-base text-white hover:underline">truejoyproject@gmail.com</a>
                  </div>
                </div>
              </StaggerItem>
              <StaggerItem variant="slideLeft">
                <a href="https://www.instagram.com/truejoyproject" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 group">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
                    <Instagram className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">Instagram</p>
                    <p className="text-base text-white group-hover:underline">@truejoyproject</p>
                  </div>
                </a>
              </StaggerItem>
              <StaggerItem variant="wobble">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">Ubicación</p>
                    <p className="text-base text-white">Maldonado, Uruguay</p>
                  </div>
                </div>
              </StaggerItem>
            </StaggerContainer>
          </ScrollReveal>

          <ScrollReveal variant="slideLeft" delay={0.2} className="bg-white/10 rounded-3xl p-8 backdrop-blur-sm">
            <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="name"
                  className="block text-xs uppercase tracking-wider text-white/70 mb-2"
                >
                  Nombre
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-true-orange"
                  placeholder="Tu nombre"
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs uppercase tracking-wider text-white/70 mb-2"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-true-orange"
                  placeholder="tu@email.com"
                />
              </div>
              <div>
                <label
                  htmlFor="message"
                  className="block text-xs uppercase tracking-wider text-white/70 mb-2"
                >
                  Mensaje
                </label>
                <textarea
                  id="message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-true-orange resize-none"
                  placeholder="Escribe tu mensaje..."
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-true-orange px-8 py-4 text-base font-bold text-white tracking-wider uppercase transition-all hover:bg-true-orange-hover hover:scale-[1.02] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Enviar mensaje
                  </>
                )}
              </button>
            </form>
          </ScrollReveal>
        </div>
      </div>
    </footer>
  )
}
