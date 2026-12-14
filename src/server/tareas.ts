// Lectura de tareas para el tablero del administrador. No importa nada de next/*: recibe el cliente de
// Supabase para poder probarse contra una base real. Las políticas RLS siguen decidiendo qué se ve.
import type { SupabaseClient } from "@supabase/supabase-js";
import { agruparPorEstado, calcularEstado } from "@/domain/estado";
import type { EstadoTarea, TareaPaso } from "@/domain/tipos";

export type TareaVista = {
  id: string;
  descripcion: string;
  lugar: string;
  venceEn: string;
  creadaEn: string;
  iniciadaEn: string | null;
  observaciones: string | null;
  indicacionesAdmin: string | null;
  terminadaEn: string | null;
  terminadaPorNombre: string | null;
  estado: EstadoTarea;
  /** Nombres de los responsables, en orden alfabético (R39). */
  responsables: string[];
  /** Identificadores de los responsables (para editar la asignación). */
  responsableIds: string[];
  /** Actividad registrada (D1): impide eliminar la tarea aunque se retiren los responsables (R17). */
  tieneActividad: boolean;
  pasos: Pick<TareaPaso, "id" | "orden" | "texto" | "marcado_por_nombre" | "marcado_en">[];
  pasosMarcados: number;
  pasosTotales: number;
};

type Fila = {
  id: string;
  descripcion: string;
  lugar: string;
  vence_en: string;
  creada_en: string;
  iniciada_en: string | null;
  observaciones: string | null;
  indicaciones_admin?: string | null;
  tiene_actividad: boolean;
  terminada_en: string | null;
  terminada_por: string | null;
  tarea_responsables: { estudiante_id: string; perfiles: { nombre: string } | null }[];
  tarea_pasos: TareaVista["pasos"];
};

const COLUMNAS =
  "*, " +
  "tarea_responsables(estudiante_id, perfiles(nombre)), tarea_pasos(id, orden, texto, marcado_por_nombre, marcado_en)";

function aVista(f: Fila, ahora: Date, nombres: Map<string, string>): TareaVista {
  const responsables = f.tarea_responsables
    .map((r) => r.perfiles?.nombre)
    .filter((n): n is string => Boolean(n))
    .sort((a, b) => a.localeCompare(b, "es"));
  const pasos = [...f.tarea_pasos].sort((a, b) => a.orden - b.orden);
  return {
    id: f.id,
    descripcion: f.descripcion,
    lugar: f.lugar,
    venceEn: f.vence_en,
    creadaEn: f.creada_en,
    iniciadaEn: f.iniciada_en,
    observaciones: f.observaciones,
    indicacionesAdmin: f.indicaciones_admin ?? null,
    terminadaEn: f.terminada_en,
    terminadaPorNombre: f.terminada_por ? (nombres.get(f.terminada_por) ?? null) : null,
    estado: calcularEstado(
      { terminada: f.terminada_en !== null, venceEn: f.vence_en, tieneResponsables: f.tarea_responsables.length > 0,
        iniciadaEn: f.iniciada_en, tieneActividad: f.tiene_actividad },
      ahora,
    ),
    responsables,
    responsableIds: f.tarea_responsables.map((r) => r.estudiante_id),
    tieneActividad: f.tiene_actividad,
    pasos,
    pasosMarcados: pasos.filter((p) => p.marcado_por_nombre !== null).length,
    pasosTotales: pasos.length,
  };
}

async function nombresDe(supabase: SupabaseClient, ids: string[]) {
  const mapa = new Map<string, string>();
  if (ids.length === 0) return mapa;
  const { data } = await supabase.from("perfiles").select("id, nombre").in("id", ids);
  (data ?? []).forEach((p: { id: string; nombre: string }) => mapa.set(p.id, p.nombre));
  return mapa;
}

export type ResultadoTablero =
  | { ok: true; tareas: TareaVista[]; grupos: ReturnType<typeof agruparPorEstado<TareaVista>> }
  | { ok: false; mensaje: string };

/** Todas las tareas visibles para quien consulta, con su estado calculado y agrupadas (R35, R37). */
export async function obtenerTablero(supabase: SupabaseClient, ahora: Date = new Date()): Promise<ResultadoTablero> {
  const { data, error } = await supabase.from("tareas").select(COLUMNAS);
  if (error) return { ok: false, mensaje: "No se pudieron cargar las tareas." };
  const filas = (data ?? []) as unknown as Fila[];
  const nombres = await nombresDe(
    supabase,
    filas.map((f) => f.terminada_por).filter((x): x is string => x !== null),
  );
  const tareas = filas.map((f) => aVista(f, ahora, nombres));
  return { ok: true, tareas, grupos: agruparPorEstado(tareas.map((t) => ({ ...t }))) };
}

export type ResultadoDetalle =
  | { ok: true; tarea: TareaVista }
  | { ok: false; noEncontrada: boolean; mensaje: string };

/** Una tarea por id; «noEncontrada» si no existe o RLS no la deja ver. */
export async function obtenerTarea(
  supabase: SupabaseClient,
  id: string,
  ahora: Date = new Date(),
): Promise<ResultadoDetalle> {
  const { data, error } = await supabase.from("tareas").select(COLUMNAS).eq("id", id).maybeSingle();
  if (error) return { ok: false, noEncontrada: error.code === "22P02", mensaje: "No se pudo cargar la tarea." };
  if (!data) return { ok: false, noEncontrada: true, mensaje: "La tarea no existe." };
  const fila = data as unknown as Fila;
  const nombres = await nombresDe(supabase, fila.terminada_por ? [fila.terminada_por] : []);
  return { ok: true, tarea: aVista(fila, ahora, nombres) };
}
