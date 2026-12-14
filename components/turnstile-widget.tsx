"use client"

import { useEffect, useRef, useState } from "react"
import Script from "next/script"

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileOptions) => string
      reset: (widgetId: string) => void
      remove: (widgetId: string) => void
    }
  }
}

type TurnstileOptions = {
  sitekey: string
  action: string
  language: string
  callback: (token: string) => void
  "expired-callback": () => void
  "error-callback": () => void
}

const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

type TurnstileWidgetProps = {
  siteKey: string
  action: string
  /** null = el token venció o falló: hay que volver a resolver el desafío. */
  onToken: (token: string | null) => void
  /** Cada cambio vuelve a pedir un desafío (el token es de un solo uso). */
  resetKey: number
}

export function TurnstileWidget({ siteKey, action, onToken, resetKey }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const onTokenRef = useRef(onToken)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    const container = containerRef.current
    if (!ready || !container || !window.turnstile) return

    const widgetId = window.turnstile.render(container, {
      sitekey: siteKey,
      action,
      language: "es",
      callback: (token) => onTokenRef.current(token),
      "expired-callback": () => onTokenRef.current(null),
      "error-callback": () => onTokenRef.current(null),
    })
    widgetIdRef.current = widgetId
    return () => {
      window.turnstile?.remove(widgetId)
      widgetIdRef.current = null
    }
  }, [ready, siteKey, action])

  useEffect(() => {
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current)
  }, [resetKey])

  // onReady corre al cargar el script y también cada vez que el componente se monta de nuevo
  return (
    <>
      <Script src={TURNSTILE_SCRIPT} strategy="afterInteractive" onReady={() => setReady(true)} />
      <div ref={containerRef} />
    </>
  )
}
