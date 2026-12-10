// Reglas puras de Markdown: texto plano para metadata y tarjetas, y la barra de formato del editor.

const META_DESCRIPTION_LENGTH = 160

// Un delimitador abre pegado a un texto y cierra pegado a un texto: "2 * 3 * 4" no es cursiva.
// Con "_" además tiene que estar en el borde de una palabra: "precio_de_lista" se conserva.
// Sin lookbehind: Safari anterior a 16.4 no puede ni parsear el archivo. El borde se captura y se repone.
const EMPHASIS: [RegExp, string][] = [
  [/\*\*\*(?=\S)(.*?\S)\*\*\*/g, "$1"],
  [/\*\*(?=\S)(.*?\S)\*\*/g, "$1"],
  [/(^|[^\p{L}\p{N}_])__(?=\S)(.*?\S)__(?![\p{L}\p{N}_])/gu, "$1$2"],
  [/\*(?=[^\s*])([^*]*?[^\s*])\*/g, "$1"],
  [/(^|[^\p{L}\p{N}_])_(?=[^\s_])(.*?[^\s_])_(?![\p{L}\p{N}_])/gu, "$1$2"],
]

const BLOCK_PREFIX = /^\s*(?:>\s?|#{1,6}\s+|[-*+]\s+|\d{1,9}[.)]\s+)/
const THEMATIC_BREAK = /^\s*([-*_])(?:\s*\1){2,}\s*$/
// Marcador temporal para los caracteres escapados con "\" (zona de uso privado)
const ESCAPE_BASE = 0xe000

function stripLine(line: string): string {
  if (THEMATIC_BREAK.test(line)) return ""
  let text = line
  // Los prefijos se pueden anidar: "> - item"
  while (BLOCK_PREFIX.test(text)) text = text.replace(BLOCK_PREFIX, "")
  return text
}

/** Texto plano de una descripción en Markdown. El HTML queda como texto, igual que al renderizar. */
export function stripMarkdown(markdown: string | null | undefined): string {
  if (!markdown) return ""
  let text = markdown
    .replace(/\\\r?\n/g, "\n")
    .replace(/\\([!-/:-@[-`{-~])/g, (_, char: string) => String.fromCharCode(ESCAPE_BASE + char.charCodeAt(0)))
    .split(/\r?\n/)
    .map(stripLine)
    .join("\n")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
  for (const [pattern, replacement] of EMPHASIS) text = text.replace(pattern, replacement)
  return text
    .replace(/[-]/g, (char) => String.fromCharCode(char.charCodeAt(0) - ESCAPE_BASE))
    .replace(/\s+/g, " ")
    .trim()
}

export function metaDescription(markdown: string | null | undefined): string | undefined {
  return stripMarkdown(markdown).slice(0, META_DESCRIPTION_LENGTH) || undefined
}

export type MarkdownFormat = "bold" | "italic" | "bulletList" | "orderedList"

export interface MarkdownSelection {
  value: string
  selectionStart: number
  selectionEnd: number
}

const LIST_MARKER = /^(\s*(?:[-*+]|\d{1,9}[.)])\s+)/
// Prefijos de línea que los marcadores de negrita y cursiva no pueden envolver
const LINE_PREFIX = /^\s*(?:>\s?|#{1,6}\s+|[-*+]\s+|\d{1,9}[.)]\s+)/
const BULLET = /^\s*[-*+]\s+/
const ORDERED = /^\s*\d{1,9}[.)]\s+/

const countStars = (text: string, fromEnd: boolean) =>
  (fromEnd ? text.match(/\*+$/) : text.match(/^\*+/))?.[0].length ?? 0

/** Con 2 asteriscos hay negrita; con 1 o 3 hay cursiva. */
const hasMark = (stars: number, size: number) => (size === 2 ? stars >= 2 : stars % 2 === 1)

function wrapInline(value: string, start: number, end: number, size: number, placeholder: string): MarkdownSelection {
  const marker = "*".repeat(size)
  let selected = value.slice(start, end)

  if (selected.includes("\n")) {
    // La negrita y la cursiva no cruzan líneas: se aplica a cada una, después de su prefijo
    const lines = selected.split("\n").map((line) => {
      const prefix = line.match(LINE_PREFIX)?.[0] ?? ""
      return { line, prefix, content: line.slice(prefix.length).trim() }
    })
    const isMarked = (content: string) =>
      content.length > size * 2 && hasMark(Math.min(countStars(content, false), countStars(content, true)), size)
    const filled = lines.filter(({ content }) => content)
    const remove = filled.length > 0 && filled.every(({ content }) => isMarked(content))

    const replaced = lines
      .map(({ line, prefix, content }) => {
        if (!content) return line
        if (remove) return prefix + content.slice(size, -size)
        return isMarked(content) ? prefix + content : `${prefix}${marker}${content}${marker}`
      })
      .join("\n")
    return {
      value: value.slice(0, start) + replaced + value.slice(end),
      selectionStart: start,
      selectionEnd: start + replaced.length,
    }
  }

  // Con una sola línea también: la lista deja seleccionado su marcador
  const lineStart = value.lastIndexOf("\n", start - 1) + 1
  const prefixEnd = lineStart + (value.slice(lineStart).split("\n")[0].match(LINE_PREFIX)?.[0].length ?? 0)
  if (start < prefixEnd) {
    start = prefixEnd
    end = Math.max(end, prefixEnd)
    selected = value.slice(start, end)
  }

  // Los espacios quedan fuera de los marcadores: "** texto **" no es negrita
  if (selected.trim()) {
    start += selected.length - selected.trimStart().length
    end -= selected.length - selected.trimEnd().length
  }
  let text = value.slice(start, end) || placeholder
  let before = value.slice(0, start)
  let after = value.slice(end)

  const outside = Math.min(countStars(before, true), countStars(after, false))
  const inside = Math.min(countStars(text, false), countStars(text, true))

  if (hasMark(outside, size)) {
    before = before.slice(0, -size)
    after = after.slice(size)
  } else if (text.length > size * 2 && hasMark(inside, size)) {
    text = text.slice(size, -size)
  } else {
    before += marker
    after = marker + after
  }

  return { value: before + text + after, selectionStart: before.length, selectionEnd: before.length + text.length }
}

function toggleList(value: string, start: number, end: number, ordered: boolean): MarkdownSelection {
  const from = value.lastIndexOf("\n", start - 1) + 1
  // Una selección que termina justo después de un salto no incluye la línea siguiente
  const last = end > start && value[end - 1] === "\n" ? end - 1 : end
  const newline = value.indexOf("\n", last)
  const to = newline === -1 ? value.length : newline

  const lines = value.slice(from, to).split("\n")
  const filled = lines.filter((line) => line.trim())
  const own = ordered ? ORDERED : BULLET
  const remove = filled.length > 0 && filled.every((line) => own.test(line))

  let number = 0
  const replaced = lines
    .map((line) => {
      if (!line.trim() && filled.length > 0) return line
      const content = line.replace(LIST_MARKER, "")
      if (remove) return content
      number += 1
      return `${ordered ? `${number}.` : "-"} ${content}`
    })
    .join("\n")

  const next = value.slice(0, from) + replaced + value.slice(to)
  const cursor = from + replaced.length
  return { value: next, selectionStart: filled.length > 0 ? from : cursor, selectionEnd: cursor }
}

export function applyMarkdownFormat(
  value: string,
  start: number,
  end: number,
  format: MarkdownFormat,
  placeholder: string,
): MarkdownSelection {
  if (format === "bold" || format === "italic") {
    return wrapInline(value, start, end, format === "bold" ? 2 : 1, placeholder)
  }
  return toggleList(value, start, end, format === "orderedList")
}
