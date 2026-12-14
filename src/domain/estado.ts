// Cálculo de estados de tarea (PRD v0.4: R31–R35, R37). Funciones puras, sin I/O.
import { ESTADOS_TAREA, type EstadoTarea } from "./tipos";

/** Umbral de «por vencer»: 30 minutos antes de la hora límite, único para todas las tareas (R33, S-09; A-05 abierto). */
export const UMBRAL_POR_VENCER_MS = 30 * 60 * 1000;

/** Orden del tablero (R37): vencidas → por vencer → pendiente → en ejecución → sin asignar → terminadas. */
export const ORDEN_ESTADOS: readonly EstadoTarea[] = ESTADOS_TAREA;

export type EntradaEstado = {
  terminada: boolean;
  /** Hora límite (ISO o Date). */
  venceEn: string | Date;
  tieneResponsables: boolean;
  iniciadaEn?: string | null;
  tieneActividad?: boolean;
};

const ms = (d: string | Date) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

/**
 * Precedencia de cálculo (R35, S-25), distinta del orden del tablero (R37):
 * Los plazos tienen prioridad sobre la fase. Sin columna de inicio se mantiene la clasificación anterior.
 */
export function calcularEstado(t: EntradaEstado, ahora: Date = new Date()): EstadoTarea {
  if (t.terminada) return "terminada";
  const vence = ms(t.venceEn);
  const actual = ahora.getTime();
  if (actual >= vence) return "vencida";
  if (actual >= vence - UMBRAL_POR_VENCER_MS) return "por_vencer";
  if (!t.tieneResponsables) return "sin_asignar";
  return t.iniciadaEn === null && !t.tieneActividad ? "pendiente" : "en_ejecucion";
}

/**
 * Agrupa por estado en el orden del tablero (R37). Dentro de cada grupo, por hora límite ascendente
 * (para «por vencer»: de la más cercana a la más lejana, S-25); el orden de los demás grupos no está
 * definido en el PRD y se fija igual por determinismo [propuesta técnica].
 */
export function agruparPorEstado<T extends { estado: EstadoTarea; venceEn: string | Date }>(
  tareas: T[],
): { estado: EstadoTarea; tareas: T[] }[] {
  return ORDEN_ESTADOS.map((estado) => ({
    estado,
    tareas: tareas
      .filter((t) => t.estado === estado)
      .sort((a, b) => ms(a.venceEn) - ms(b.venceEn)),
  }));
}
