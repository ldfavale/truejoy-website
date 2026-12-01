"use client"

import { useRef, useState } from "react"
import { Bold, Italic, List, ListOrdered } from "lucide-react"
import { Markdown } from "@/components/markdown"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { adminMessages } from "@/lib/admin/messages"
import { applyMarkdownFormat, type MarkdownFormat } from "@/lib/markdown"

const messages = adminMessages.markdown

const TOOLS = [
  { format: "bold", Icon: Bold },
  { format: "italic", Icon: Italic },
  { format: "bulletList", Icon: List },
  { format: "orderedList", Icon: ListOrdered },
] as const

interface MarkdownEditorProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  rows: number
  "aria-invalid"?: boolean
  "aria-describedby"?: string
}

export function MarkdownEditor({ id, label, value, onChange, rows, ...aria }: MarkdownEditorProps) {
  const textarea = useRef<HTMLTextAreaElement>(null)
  const [tab, setTab] = useState("write")

  const apply = (format: MarkdownFormat) => {
    const element = textarea.current
    if (!element) return
    const result = applyMarkdownFormat(value, element.selectionStart, element.selectionEnd, format, messages.placeholder)
    onChange(result.value)
    // La selección se restaura cuando React ya escribió el valor nuevo
    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(result.selectionStart, result.selectionEnd)
    })
  }

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="write">{messages.write}</TabsTrigger>
          <TabsTrigger value="preview">{messages.preview}</TabsTrigger>
        </TabsList>
        <div role="toolbar" aria-label={messages.toolbar(label)} className="flex gap-1">
          {TOOLS.map(({ format, Icon }) => (
            <Button
              key={format}
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={messages.formats[format]}
              title={messages.formats[format]}
              disabled={tab !== "write"}
              onClick={() => apply(format)}
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>
      <TabsContent value="write">
        <Textarea
          {...aria}
          ref={textarea}
          id={id}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </TabsContent>
      <TabsContent value="preview" className="min-h-24 rounded-2xl border border-true-beige-border bg-white px-4 py-3 text-sm">
        {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-true-gray">{messages.emptyPreview}</p>}
      </TabsContent>
    </Tabs>
  )
}
