"use client"

import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"

/** Input numérico con flechas. La rueda del mouse no cambia el valor: sin foco, solo hace scroll. */
export function NumberInput({ onWheel, ...props }: Omit<ComponentProps<typeof Input>, "type">) {
  return (
    <Input
      {...props}
      type="number"
      onWheel={(event) => {
        event.currentTarget.blur()
        onWheel?.(event)
      }}
    />
  )
}
