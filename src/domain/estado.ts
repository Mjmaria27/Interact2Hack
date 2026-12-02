// Cálculo de estados de tarea (PRD v0.4: R31–R35, R37). Funciones puras, sin I/O.
import type { EstadoTarea } from "./tipos";

/** Umbral de «por vencer»: 30 minutos antes de la hora límite, único para todas las tareas (R33, S-09; A-05 abierto). */
export const UMBRAL_POR_VENCER_MS = 30 * 60 * 1000;

/** Orden del tablero (R37): vencidas → por vencer → en ejecución → sin asignar → terminadas. */
export const ORDEN_ESTADOS: readonly EstadoTarea[] = [
  "vencida",
  "por_vencer",
  "en_ejecucion",
  "sin_asignar",
  "terminada",
];

export type EntradaEstado = {
  terminada: boolean;
  /** Hora límite (ISO o Date). */
  venceEn: string | Date;
  tieneResponsables: boolean;
};

const ms = (d: string | Date) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

/**
 * Precedencia de cálculo (R35, S-25), distinta del orden del tablero (R37):
 * 1) terminada; 2) si no, vencida; 3) si no, por vencer; 4) si no y con responsables, en ejecución; 5) si no, sin asignar.
 * - Vencida desde el instante exacto de la hora límite (R34, S-09).
 * - Por vencer desde 30 minutos antes, incluido ese instante, hasta justo antes de la hora límite (R33).
 * - Tener o no responsables no fija el estado: solo decide entre «en ejecución» y «sin asignar» (R32, R35).
 */
export function calcularEstado(t: EntradaEstado, ahora: Date = new Date()): EstadoTarea {
  if (t.terminada) return "terminada";
  const vence = ms(t.venceEn);
  const actual = ahora.getTime();
  if (actual >= vence) return "vencida";
  if (actual >= vence - UMBRAL_POR_VENCER_MS) return "por_vencer";
  return t.tieneResponsables ? "en_ejecucion" : "sin_asignar";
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
