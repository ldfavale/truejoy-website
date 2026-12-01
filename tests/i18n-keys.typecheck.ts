// E10: lo comprueba `npm run typecheck` (no se ejecuta). Las claves salen del AppConfig de global.d.ts.
import { useTranslations } from "next-intl"

export function useKeysAreTyped() {
  const t = useTranslations()
  t("admin.errors.nameRequired")
  // @ts-expect-error una clave que no existe en messages/es-UY.json no compila
  t("admin.errors.doesNotExist")
}
