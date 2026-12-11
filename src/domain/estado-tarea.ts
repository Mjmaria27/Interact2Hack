
import type { EstadoTarea } from "./tipos";

type DatosEstado = {
  vence_en: string;
  terminada_en: string | null;
  cantidadResponsables: number;
};

/**
 * Calcula el estado de una tarea según R31-R35 del PRD v0.4.
 *
 * Precedencia:
 * 1. Terminada
 * 2. Vencida
 * 3. Por vencer
 * 4. En ejecución
 * 5. Sin asignar
 *
 * Implementación provisional hasta integrar SPEC-05.
 */
export function calcularEstadoTarea(
  tarea: DatosEstado,
  ahora: Date = new Date(),
): EstadoTarea {
  if (tarea.terminada_en !== null) {
    return "terminada";
  }

  const vencimiento = new Date(tarea.vence_en).getTime();
  const tiempoRestante = vencimiento - ahora.getTime();

  if (tiempoRestante <= 0) {
    return "vencida";
  }

  if (tiempoRestante <= 30 * 60 * 1000) {
    return "por_vencer";
  }

  if (tarea.cantidadResponsables > 0) {
    return "en_ejecucion";
  }

  return "sin_asignar";
}
