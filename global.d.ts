import type messages from "./messages/es-UY.json"
import type { formats, LOCALE } from "./lib/i18n/config"

// Claves y formatos tipados: una clave inexistente rompe `npm run typecheck`
declare module "next-intl" {
  interface AppConfig {
    Locale: typeof LOCALE
    Messages: typeof messages
    Formats: typeof formats
  }
}
