// Traductor real de next-intl con los mensajes es-UY, para comprobar el texto que ve el usuario.
import { createFormatter, createTranslator } from "next-intl"
import messages from "../messages/es-UY.json" with { type: "json" }
import { formats, LOCALE } from "../lib/i18n/config.ts"

export const t = createTranslator({ locale: LOCALE, messages, formats })
export const format = createFormatter({ locale: LOCALE, formats })
