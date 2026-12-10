"use client"

import { MotionConfig } from "framer-motion"
import { type ReactNode } from "react"

/**
 * Respeta "reducir movimiento" sin cambiar el árbol renderizado: servidor y cliente
 * deben coincidir, porque la hidratación no corrige el opacity: 0 inicial.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
