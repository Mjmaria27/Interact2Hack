// Escritura de tareas para el administrador (SPEC-06). Recibe el cliente de Supabase con la sesión del usuario:
// la RLS y los triggers de la base de datos (R8, R17, R18, R19, R22, R29, R47, S-28, S-34) son la autoridad final.
// No importa nada de next/* para poder probarse contra una base real. Nunca usa service_role.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DatosTarea } from "@/domain/tarea-form";

export type Estudiante = { id: string; nombre: string; disponible: boolean };

export type ResultadoEscritura<T = undefined> =
  | { ok: true; datos: T }
  | { ok: false; mensaje: string; codigo: "bloqueada" | "bloqueo_perdido" | "terminada" | "permiso" | "datos" | "desconocido" };

/** Traduce los mensajes de las reglas de la base de datos a textos claros para el administrador. */
export function traducirError(mensaje: string | undefined): { mensaje: string; codigo: Extract<ResultadoEscritura, { ok: false }>["codigo"] } {
  const m = mensaje ?? "";
  if (m.includes("(R18)") || m.includes("editando esta tarea"))
    return { mensaje: "El bloqueo de edición está ocupado o caducó. Vuelve a abrir la tarea antes de guardar.", codigo: "bloqueada" };
  if (m.includes("(R29)") || m.includes("(R19)") || m.includes("(R22)") && m.includes("terminada"))
    return { mensaje: "La tarea ya está terminada y no se puede modificar.", codigo: "terminada" };
  if (m.includes("Inicio registrado"))
    return { mensaje: "La tarea ya se inició. Se conserva el historial de ejecución.", codigo: "datos" };
  if (m.includes("Observaciones de ejecución"))
    return { mensaje: "La tarea tiene observaciones de ejecución y no se puede eliminar.", codigo: "datos" };
  if (m.includes("actividad registrada"))
    return { mensaje: "No se puede eliminar: la tarea ya tiene actividad registrada (algún paso se marcó).", codigo: "datos" };
  if (m.includes("R17"))
    return { mensaje: "No se puede eliminar una tarea con responsables. Retira primero a sus responsables.", codigo: "datos" };
  if (m.includes("(R20)")) return { mensaje: "Solo se pueden asignar estudiantes activos.", codigo: "datos" };
  if (m.includes("(S-34)")) return { mensaje: "El checklist necesita al menos un paso.", codigo: "datos" };
  if (m.includes("row-level security") || m.includes("permission denied") || m.includes("Solo un administrador"))
    return { mensaje: "No tienes permiso para realizar esta acción.", codigo: "permiso" };
  return { mensaje: "No se pudo guardar. Tus cambios siguen en esta pantalla; vuelve a intentarlo.", codigo: "desconocido" };
}

const fallo = (e: { message?: string; code?: string } | null | undefined): Extract<ResultadoEscritura, { ok: false }> => {
  if (e?.code === "P0818") {
    return { ok: false, codigo: "bloqueo_perdido", mensaje: "Tu borrador sigue aquí. Recupera la edición antes de guardar." };
  }
  if (e?.code === "55P03" || e?.code === "40P01") {
    return { ok: false, codigo: "bloqueada", mensaje: "Hay otra operación activa. Vuelve a intentar el guardado completo." };
  }
  if (e?.code === "42501") {
    return { ok: false, codigo: "permiso", mensaje: "No se encontró la tarea o no tienes permiso para realizar esta acción." };
  }
  return { ok: false, ...traducirError(e?.message) };
};

/** Estudiantes activos (no dados de baja), en orden alfabético: los únicos que se pueden asignar (R20). */
export async function listarEstudiantes(supabase: SupabaseClient): Promise<Estudiante[]> {
  const { data } = await supabase
    .from("perfiles")
    .select("id, nombre, disponible")
    .eq("rol", "estudiante")
    .is("eliminado_en", null)
    .order("nombre");
  return (data ?? []) as Estudiante[];
}

/** Crea la tarea, su checklist y sus responsables en una sola transacción (función SQL `crear_tarea`). */
export async function crearTarea(supabase: SupabaseClient, d: DatosTarea): Promise<ResultadoEscritura<{ id: string }>> {
  const { data, error } = await supabase.rpc("crear_tarea_con_indicaciones", {
    p_descripcion: d.descripcion,
    p_lugar: d.lugar,
    p_vence_en: d.venceEn,
    p_pasos: d.pasos.map((p) => p.texto),
    p_responsables: d.responsables,
    p_indicaciones_admin: d.indicacionesAdmin ?? null,
  });
  if (error || typeof data !== "string") return fallo(error);
  return { ok: true, datos: { id: data } };
}

/**
 * Guarda datos, checklist y responsables en una transacción que exige el
 * bloqueo R18 vigente. La base conserva los pasos marcados (R46).
 */
export async function actualizarTarea(
  supabase: SupabaseClient,
  id: string,
  d: DatosTarea,
  token: string | null,
): Promise<ResultadoEscritura> {
  const { data, error } = await supabase.rpc("actualizar_tarea_admin", {
    p_tarea: id,
    p_descripcion: d.descripcion,
    p_lugar: d.lugar,
    p_vence_en: d.venceEn,
    p_pasos: d.pasos,
    p_responsables: d.responsables,
    p_token: token,
  });
  if (error || typeof data !== "string" || data.toLowerCase() !== id.toLowerCase()) return fallo(error);
  return { ok: true, datos: undefined };
}

export async function gestionarBloqueoTarea(
  supabase: SupabaseClient,
  id: string,
  operacion: "adquirir" | "renovar" | "liberar",
  token: string | null = null,
) {
  const { data, error } = await supabase.rpc("gestionar_bloqueo_tarea", {
    p_tarea: id,
    p_operacion: operacion,
    p_token: token,
  });
  if (error?.code === "42501") return { estado: "perdido" } as const;
  if (error) return { estado: "error" } as const;
  if (typeof data !== "string") return { estado: "perdido" } as const;
  return { estado: "vigente", token: data } as const;
}

/** Elimina una tarea. La base de datos rechaza las que tienen responsables, actividad o están terminadas (R17, R19). */
export async function eliminarTarea(supabase: SupabaseClient, id: string): Promise<ResultadoEscritura> {
  const r = await supabase.from("tareas").delete().eq("id", id).select("id");
  if (r.error) {
    const error = fallo(r.error);
    if (error.codigo === "bloqueada") return { ...error, mensaje: "Hay otra operación en curso. Espera a que termine y vuelve a intentarlo." };
    if (error.codigo === "desconocido") return { ...error, mensaje: "No se pudo confirmar la eliminación. Comprueba la lista de tareas." };
    return error;
  }
  if (!r.data?.length) return { ok: false, codigo: "permiso", mensaje: "No se encontró la tarea o no tienes acceso a ella." };
  return { ok: true, datos: undefined };
}
