import ReactMarkdown from "react-markdown"
import { cn } from "@/lib/utils"

// Sin plugins de HTML crudo: react-markdown muestra el HTML como texto y filtra URLs peligrosas
const STYLES = [
  "flex flex-col gap-4 break-words",
  // pre-line: los saltos de línea de las descripciones en texto plano se siguen viendo
  "[&_p]:whitespace-pre-line [&_p_br]:hidden",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_a]:text-true-orange [&_a]:underline [&_strong]:font-bold",
]

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn(STYLES, className)}>
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  )
}
