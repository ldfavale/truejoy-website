"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { adminListHref, type AdminStatus } from "@/lib/admin/list-rules"
import { adminMessages } from "@/lib/admin/messages"

const messages = adminMessages.list
// Espera desde la última tecla antes de buscar
const SEARCH_DELAY_MS = 300

interface AdminSearchProps {
  search: string
  status: AdminStatus
}

export function AdminSearch({ search, status }: AdminSearchProps) {
  const router = useRouter()
  const [draft, setDraft] = useState(search)
  const [pending, startTransition] = useTransition()
  // Última búsqueda pedida desde acá: su respuesta no debe pisar lo que se siguió escribiendo
  const [sent, setSent] = useState(search)

  // Solo una búsqueda que cambia desde afuera (atrás/adelante) reemplaza el texto
  const [serverSearch, setServerSearch] = useState(search)
  if (search !== serverSearch) {
    setServerSearch(search)
    if (search !== sent) {
      setSent(search)
      setDraft(search)
    }
  }

  const navigate = (value: string) => {
    const query = value.trim()
    if (query === sent) return
    setSent(query)
    // replace: escribir no debe llenar el historial con una entrada por tecla
    startTransition(() => router.replace(adminListHref(query, status), { scroll: false }))
  }

  useEffect(() => {
    const timer = setTimeout(() => navigate(draft), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo el texto dispara la búsqueda
  }, [draft])

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(event) => {
        // Enter busca sin esperar
        event.preventDefault()
        navigate(draft)
      }}
    >
      <Input
        type="search"
        name="q"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={messages.searchPlaceholder}
        aria-label={messages.searchPlaceholder}
        className="bg-white pr-9"
      />
      {pending && (
        <Loader2
          aria-hidden
          className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-true-gray"
        />
      )}
    </form>
  )
}
