import assert from "node:assert/strict"
import { test } from "node:test"
import { applyMarkdownFormat, metaDescription, stripMarkdown, type MarkdownFormat } from "../lib/markdown.ts"

test("E14: the meta description has no Markdown syntax", () => {
  assert.equal(metaDescription("**Divertido** para toda la familia"), "Divertido para toda la familia")
})

test("D11: toolbar formats and common Markdown are stripped to plain text", () => {
  assert.equal(stripMarkdown("__fuerte__ y *suave* y _leve_ y ***ambos***"), "fuerte y suave y leve y ambos")
  assert.equal(stripMarkdown("- uno\n- dos\n\n1. tres\n2) cuatro\n  * anidado"), "uno dos tres cuatro anidado")
  assert.equal(stripMarkdown("## Título\n> cita\n\n---\n\n[link](https://a.test) ![foto](/a.png) `código`"), "Título cita link foto código")
  assert.equal(stripMarkdown("a  \nb\\\nc"), "a b c")
})

test("D11: text that only looks like Markdown is kept", () => {
  for (const text of ["2 * 3 * 4", "precio_de_lista_final", "Edad 6 - 12 años", "Salmo 17:22. Gozo", "#1 en ventas", "¡**"]) {
    assert.equal(stripMarkdown(text), text)
  }
  assert.equal(stripMarkdown("literal \\*asteriscos\\*"), "literal *asteriscos*")
})

test("D11: underscore emphasis is stripped at the start, side by side and after punctuation", () => {
  assert.equal(stripMarkdown("_uno_ _dos_ (__tres__) ¡_cuatro_!"), "uno dos (tres) ¡cuatro!")
})

test("E15: HTML stays as literal text", () => {
  assert.equal(stripMarkdown("<script>alert(1)</script>"), "<script>alert(1)</script>")
})

test("D11: the meta description keeps the first 160 characters of the plain text", () => {
  assert.equal(metaDescription(`**${"a".repeat(200)}**`), "a".repeat(160))
  assert.equal(metaDescription(null), undefined)
  assert.equal(metaDescription("  "), undefined)
})

// Los corchetes marcan la selección
function format(marked: string, kind: MarkdownFormat): string {
  const start = marked.indexOf("[")
  const end = marked.indexOf("]") - 1
  const result = applyMarkdownFormat(marked.replace(/[[\]]/g, ""), start, end, kind, "texto")
  const { value, selectionStart, selectionEnd } = result
  return `${value.slice(0, selectionStart)}[${value.slice(selectionStart, selectionEnd)}]${value.slice(selectionEnd)}`
}

test("D10: bold and italic wrap the selection and toggle off", () => {
  assert.equal(format("un [juego] nuevo", "bold"), "un **[juego]** nuevo")
  assert.equal(format("un **[juego]** nuevo", "bold"), "un [juego] nuevo")
  assert.equal(format("un [**juego**] nuevo", "bold"), "un [juego] nuevo")
  assert.equal(format("un [juego] nuevo", "italic"), "un *[juego]* nuevo")
  assert.equal(format("un *[juego]* nuevo", "italic"), "un [juego] nuevo")
})

test("D10: italic on bold text adds italic instead of breaking the bold", () => {
  assert.equal(format("**[juego]**", "italic"), "***[juego]***")
  assert.equal(format("***[juego]***", "italic"), "**[juego]**")
})

test("D10: spaces stay outside the markers and an empty selection gets a placeholder", () => {
  assert.equal(format("un[ juego ]nuevo", "bold"), "un **[juego]** nuevo")
  assert.equal(format("hola []", "bold"), "hola **[texto]**")
})

test("D10: bold over several lines formats each line, after any list marker", () => {
  assert.equal(format("[- uno\n\n- dos]", "bold"), "[- **uno**\n\n- **dos**]")
})

test("D10: lists apply to whole lines, skip blank ones, switch type and toggle off", () => {
  assert.equal(format("u[no\ndo]s", "bulletList"), "[- uno\n- dos]")
  assert.equal(format("[uno\n\ndos]", "orderedList"), "[1. uno\n\n2. dos]")
  assert.equal(format("[- uno\n- dos]", "orderedList"), "[1. uno\n2. dos]")
  assert.equal(format("[1. uno\n2. dos]", "orderedList"), "[uno\ndos]")
  assert.equal(format("intro\n[uno]\nfin", "bulletList"), "intro\n[- uno]\nfin")
})

test("D10: a list on an empty line leaves the cursor after the marker", () => {
  assert.equal(format("[]", "bulletList"), "- []")
  assert.equal(format("a\n[]", "orderedList"), "a\n1. []")
})

test("D10: bold or italic right after a list keeps the list, on a single line too", () => {
  assert.equal(format("[- Cartas]", "bold"), "- **[Cartas]**")
  assert.equal(format("[- Cartas]", "italic"), "- *[Cartas]*")
  assert.equal(format("[1. Cartas]", "bold"), "1. **[Cartas]**")
  assert.equal(format("a\n[- 60 cartas]", "bold"), "a\n- **[60 cartas]**")
  assert.equal(format("[- **Cartas**]", "bold"), "- [Cartas]")
  assert.equal(format("[## Título]", "bold"), "## **[Título]**")
  const list = applyMarkdownFormat("Cartas", 0, 6, "bulletList", "texto")
  const bold = applyMarkdownFormat(list.value, list.selectionStart, list.selectionEnd, "bold", "texto")
  assert.equal(bold.value, "- **Cartas**")
})

test("D10: bold and italic toggle off over several lines", () => {
  assert.equal(format("[- **uno**\n- **dos**]", "bold"), "[- uno\n- dos]")
  assert.equal(format("[*uno*\n*dos*]", "italic"), "[uno\ndos]")
  assert.equal(format("[**uno**\ndos]", "bold"), "[**uno**\n**dos**]")
})
