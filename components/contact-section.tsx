"use client"

import { useState } from "react"
import { Mail, MapPin, Instagram, MessageCircle, Loader2, Send } from "lucide-react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { parseContactInput } from "@/lib/contact-schema"
import { sendContactMessage } from "@/app/contacto/actions"
import { whatsappUrl } from "@/lib/whatsapp"
import { INSTAGRAM_URL } from "@/lib/seo"
import { ScrollReveal, StaggerContainer, StaggerItem } from "./scroll-reveal"

export function ContactSection() {
  const t = useTranslations("storefront.home.contact")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Los textos de error son claves: se traducen con el traductor raíz
  const tRoot = useTranslations()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isSubmitting) return

    // Chequeo solo de UX: el servidor vuelve a validar todo
    const input = { name, email, message, website }
    const local = parseContactInput(input)
    if (!local.ok) {
      toast.error(tRoot(local.error))
      return
    }

    setIsSubmitting(true)
    try {
      const result = await sendContactMessage(input)
      if (!result.ok) {
        // No se limpia el formulario: el visitante conserva lo que escribió
        toast.error(tRoot(result.error))
        return
      }
      toast.success(t("sent"), {
        description: t("sentDescription", { name: name.trim(), email: email.trim() }),
        duration: 5000,
      })
      setName("")
      setEmail("")
      setMessage("")
      setWebsite("")
    } catch {
      toast.error(tRoot("storefront.home.contact.errors.sendFailed"))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <footer id="contacto" className="py-16 bg-true-blue text-white overflow-x-clip">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal variant="fadeDown" className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-sans tracking-[0.2em]">
            {t("title")}
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <ScrollReveal variant="slideRight" delay={0.1}>
            <p className="text-lg leading-relaxed text-white/90 mb-8">
              {t("intro")}
            </p>

            <StaggerContainer className="flex flex-col gap-6" stagger={0.14}>
              <StaggerItem variant="fadeUp">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">{t("emailLabel")}</p>
                    <a href="mailto:contacto@truejoyhome.com" className="text-base text-white hover:underline">{t("email")}</a>
                  </div>
                </div>
              </StaggerItem>
              <StaggerItem variant="slideLeft">
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 group">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
                    <Instagram className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">{t("instagramLabel")}</p>
                    <p className="text-base text-white group-hover:underline">{t("instagram")}</p>
                  </div>
                </a>
              </StaggerItem>
              <StaggerItem variant="fadeUp">
                <a href={whatsappUrl(t("whatsappMessage"))} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 group">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">{t("whatsappLabel")}</p>
                    <p className="text-base text-white group-hover:underline">{t("whatsapp")}</p>
                  </div>
                </a>
              </StaggerItem>
              <StaggerItem variant="wobble">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60 uppercase tracking-wider">{t("locationLabel")}</p>
                    <p className="text-base text-white">{t("location")}</p>
                  </div>
                </div>
              </StaggerItem>
            </StaggerContainer>
          </ScrollReveal>

          <ScrollReveal variant="slideLeft" delay={0.2} className="bg-white/10 rounded-3xl p-8 backdrop-blur-sm">
            <form className="relative flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
              <div>
                <label
                  htmlFor="name"
                  className="block text-xs uppercase tracking-wider text-white/70 mb-2"
                >
                  {t("name")}
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-true-orange"
                  placeholder={t("namePlaceholder")}
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs uppercase tracking-wider text-white/70 mb-2"
                >
                  {t("emailField")}
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-true-orange"
                  placeholder={t("emailPlaceholder")}
                />
              </div>
              <div>
                <label
                  htmlFor="message"
                  className="block text-xs uppercase tracking-wider text-white/70 mb-2"
                >
                  {t("message")}
                </label>
                <textarea
                  id="message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-true-orange resize-none"
                  placeholder={t("messagePlaceholder")}
                />
              </div>
              {/* Señuelo anti-bot: fuera de pantalla y fuera del orden de tabulación */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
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
                    {t("sending")}
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    {t("send")}
                  </>
                )}
              </button>
            </form>
          </ScrollReveal>
        </div>

        {/* Créditos: franja inferior discreta, separada del contenido principal */}
        <div className="mt-12 border-t border-white/20 pt-6 text-center text-sm text-white/60">
          <p>
            {t("credit.prefix")}{" "}
            <a
              href="https://www.linkedin.com/in/leonardo-favale/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/80 hover:text-violet-300 font-extrabold transition-all duration-200 border-b border-dashed border-white/30 hover:border-violet-300/50 pb-0.5"
            >
              {t("credit.author")}
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
