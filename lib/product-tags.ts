// Reglas puras de categorías y rangos de edad: un producto puede tener varios de cada uno.

// En orden de edad: dos posiciones seguidas son rangos contiguos
export const AGE_RANGES = ["0 - 2", "2 - 4", "4 - 6", "6 - 8", "8 - 10", "10+", "16+", "18+"] as const

/** Une los rangos seguidos: de "6 - 8" a "18+" se lee "6+". */
export function formatAgeRanges(values: readonly string[]): string {
  const known: readonly string[] = AGE_RANGES
  const indexes = known.flatMap((range, index) => (values.includes(range) ? [index] : []))

  const runs: [number, number][] = []
  for (const index of indexes) {
    const last = runs.at(-1)
    if (last && index === last[1] + 1) last[1] = index
    else runs.push([index, index])
  }

  const labels = runs.map(([first, last]) => {
    if (first === last) return known[first]
    const from = parseInt(known[first], 10)
    return known[last].endsWith("+") ? `${from}+` : `${from} - ${known[last].split(" - ")[1]}`
  })
  const unknown = values.filter((value) => !known.includes(value))
  return [...labels, ...unknown].join(", ")
}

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
