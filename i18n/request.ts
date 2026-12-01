import { getRequestConfig } from "next-intl/server"
import messages from "@/messages/es-UY.json"
import { formats, LOCALE } from "@/lib/i18n/config"

// Idioma fijo, sin rutas por idioma ni detección (next-intl sin i18n routing)
export default getRequestConfig(async () => ({
  locale: LOCALE,
  messages,
  formats,
}))
