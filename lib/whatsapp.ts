// Número de WhatsApp de Truejoy: lo comparten el carrito, la ficha de producto y el contacto
export const WHATSAPP_PHONE = "59891369739"

export function whatsappUrl(text: string): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`
}
