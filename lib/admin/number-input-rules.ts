/**
 * Las flechas de un input numérico cuentan los pasos desde su atributo min: con min="1" y
 * step="5" irían 1, 6, 11. Para ir de 5 en 5 se usa min="0" y el 0 que producen las flechas
 * sube al mínimo real. Lo que se escribe a mano no se toca: lo valida el formulario.
 */
export function clampSteppedValue(value: string, minimum: number, fromStepper: boolean): string {
  return fromStepper && value !== "" && Number(value) < minimum ? String(minimum) : value
}
