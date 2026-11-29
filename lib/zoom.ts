// Matemática del zoom. x/y es el desplazamiento de la imagen respecto del centro.
export const MIN_SCALE = 1
export const MAX_SCALE = 4

export interface ZoomView {
  scale: number
  x: number
  y: number
}

interface Size {
  width: number
  height: number
}

export const INITIAL_VIEW: ZoomView = { scale: MIN_SCALE, x: 0, y: 0 }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
// Evita -0, que ensucia comparaciones y estilos
const noNegativeZero = (value: number) => value || 0

export function clampView(view: ZoomView, size: Size): ZoomView {
  const scale = clamp(view.scale, MIN_SCALE, MAX_SCALE)
  const limitX = (size.width * (scale - 1)) / 2
  const limitY = (size.height * (scale - 1)) / 2
  return {
    scale,
    x: noNegativeZero(clamp(view.x, -limitX, limitX)),
    y: noNegativeZero(clamp(view.y, -limitY, limitY)),
  }
}

/** point es la posición del puntero relativa al centro del visor. */
export function zoomAt(view: ZoomView, nextScale: number, point: { x: number; y: number }, size: Size): ZoomView {
  const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE)
  const ratio = scale / view.scale
  return clampView(
    {
      scale,
      x: point.x - (point.x - view.x) * ratio,
      y: point.y - (point.y - view.y) * ratio,
    },
    size,
  )
}

export function hoverOrigin(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): string {
  const x = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100)
  const y = clamp(((clientY - rect.top) / rect.height) * 100, 0, 100)
  return `${x}% ${y}%`
}
