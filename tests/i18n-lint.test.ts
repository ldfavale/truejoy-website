import assert from "node:assert/strict"
import { test } from "node:test"
import { ESLint } from "eslint"

// Lint real del proyecto sobre un componente que no existe en disco
async function lint(code: string, filePath = "components/probe.tsx") {
  const eslint = new ESLint()
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages
    .filter((message) => message.ruleId === "react/jsx-no-literals" || message.ruleId === "no-restricted-syntax")
    .map((message) => message.line)
}

test("E9: literal text in JSX or in aria-label, alt, placeholder or title fails lint", async () => {
  const lines = await lint(
    [
      "export function Probe({ open }: { open: boolean }) {",
      "  return (",
      '    <div className="flex" data-x="ok">',
      "      Hola mundo",
      '      <span aria-label={open ? "Cerrar" : "Abrir"} />',
      '      <img alt="Foto" src="/a.png" />',
      "      <input placeholder={`Buscar`} />",
      '      <abbr title="Título" />',
      "    </div>",
      "  )",
      "}",
    ].join("\n"),
  )
  // El texto "Hola mundo" empieza justo después del ">" de la línea 3
  assert.deepEqual([...new Set(lines)], [3, 5, 6, 7, 8])
})

test("edge: translated text, allowed signs, decorative alt and components/ui pass lint", async () => {
  const ok = [
    'import { useTranslations } from "next-intl"',
    "export function Probe() {",
    '  const t = useTranslations("cart")',
    "  return (",
    '    <div className="flex" aria-label={t("label")}>',
    '      {t("title")}',
    "      <span>$</span>",
    '      <img alt="" src="/a.png" />',
    "    </div>",
    "  )",
    "}",
  ].join("\n")
  assert.deepEqual(await lint(ok), [])
  assert.deepEqual(await lint("export const X = () => <b>Hola</b>\n", "components/ui/probe.tsx"), [])
})
