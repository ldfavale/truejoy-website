// Reglas puras de categorías y rangos de edad: un producto puede tener varios de cada uno.

/** Quita vacíos, repetidos y el "Todos" que usa el catálogo para no filtrar. */
export function normalizeTags(values: readonly string[]): string[] {
  const cleaned = values.map((value) => value.trim()).filter((value) => value !== "" && value !== "Todos")
  return [...new Set(cleaned)]
}

export function collectTags(lists: readonly (readonly string[] | null | undefined)[]): string[] {
  return normalizeTags(lists.flatMap((list) => list ?? [])).sort((a, b) => a.localeCompare(b, "es"))
}

export function toggleTag(selected: readonly string[], value: string): string[] {
  return selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]
}

/**
 * Literal de array de Postgres para el filtro `ov` de PostgREST. supabase-js no pone
 * comillas, y una coma o una llave en un valor partiría el array.
 */
export function toPgArrayLiteral(values: readonly string[]): string {
  const quoted = values.map((value) => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)
  return `{${quoted.join(",")}}`
}
