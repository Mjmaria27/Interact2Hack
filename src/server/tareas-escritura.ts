// Escritura de tareas para el administrador (SPEC-06). Recibe el cliente de Supabase con la sesión del usuario:
// la RLS y los triggers de la base de datos (R8, R17, R18, R19, R22, R29, R47, S-28, S-34) son la autoridad final.
// No importa nada de next/* para poder probarse contra una base real. Nunca usa service_role.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DatosTarea } from "@/domain/tarea-form";

export type Estudiante = { id: string; nombre: string; disponible: boolean };

export type ResultadoEscritura<T = undefined> =
  | { ok: true; datos: T }
  | { ok: false; mensaje: string; codigo: "bloqueada" | "terminada" | "permiso" | "datos" | "desconocido" };

/** Traduce los mensajes de las reglas de la base de datos a textos claros para el administrador. */
export function traducirError(mensaje: string | undefined): { mensaje: string; codigo: Extract<ResultadoEscritura, { ok: false }>["codigo"] } {
  const m = mensaje ?? "";
  if (m.includes("(R18)") || m.includes("editando esta tarea"))
    return { mensaje: "Otro administrador está editando esta tarea. No puedes guardar hasta que termine.", codigo: "bloqueada" };
  if (m.includes("(R29)") || m.includes("(R19)") || m.includes("(R22)") && m.includes("terminada"))
    return { mensaje: "La tarea ya está terminada y no se puede modificar.", codigo: "terminada" };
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

const fallo = (e: { message?: string } | null | undefined): Extract<ResultadoEscritura, { ok: false }> => ({
  ok: false,
  ...traducirError(e?.message),
});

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
  const { data, error } = await supabase.rpc("crear_tarea", {
    p_descripcion: d.descripcion,
    p_lugar: d.lugar,
    p_vence_en: d.venceEn,
    p_pasos: d.pasos.map((p) => p.texto),
    p_responsables: d.responsables,
  });
  if (error || !data) return fallo(error);
  return { ok: true, datos: { id: data as string } };
}

/**
 * Edita datos, checklist y responsables de una tarea no terminada. Exige el bloqueo de edición (R18): se adquiere
 * (o renueva) antes de escribir y se libera al terminar. Los pasos ya marcados no se modifican ni se quitan (R46);
 * los demás se pueden editar, quitar o añadir (A-02 sigue abierto en el PRD). Las operaciones son consecutivas, no
 * una única transacción: si una falla, las anteriores quedan guardadas y se informa el error.
 */
export async function actualizarTarea(
  supabase: SupabaseClient,
  id: string,
  d: DatosTarea,
): Promise<ResultadoEscritura> {
  const { data: tengo, error: eb } = await supabase.rpc("adquirir_bloqueo_tarea", { p_tarea: id });
  if (eb) return fallo(eb);
  if (tengo !== true)
    return { ok: false, codigo: "bloqueada", mensaje: "Otro administrador está editando esta tarea. No puedes guardar hasta que termine." };

  try {
    // 1. Datos de la tarea.
    const up = await supabase
      .from("tareas")
      .update({ descripcion: d.descripcion, lugar: d.lugar, vence_en: d.venceEn })
      .eq("id", id)
      .select("id");
    if (up.error) return fallo(up.error);
    if (!up.data?.length) return { ok: false, codigo: "permiso", mensaje: "No se encontró la tarea o no tienes acceso a ella." };

    // 2. Checklist.
    const { data: actuales, error: ep } = await supabase
      .from("tarea_pasos")
      .select("id, orden, texto, marcado_por")
      .eq("tarea_id", id);
    if (ep) return fallo(ep);
    const porId = new Map((actuales ?? []).map((p) => [p.id as string, p]));
    const enviados = new Set(d.pasos.map((p) => p.id).filter(Boolean) as string[]);

    for (const p of actuales ?? []) {
      if (p.marcado_por === null && !enviados.has(p.id)) {
        const del = await supabase.from("tarea_pasos").delete().eq("id", p.id).select("id");
        if (del.error) return fallo(del.error);
      }
    }
    for (const p of d.pasos) {
      const previo = p.id ? porId.get(p.id) : undefined;
      if (previo && previo.marcado_por === null && previo.texto !== p.texto) {
        const r = await supabase.from("tarea_pasos").update({ texto: p.texto }).eq("id", p.id!).select("id");
        if (r.error) return fallo(r.error);
      }
    }
    let orden = Math.max(0, ...(actuales ?? []).map((p) => p.orden as number));
    for (const p of d.pasos.filter((x) => !x.id)) {
      orden += 1;
      const r = await supabase.from("tarea_pasos").insert({ tarea_id: id, orden, texto: p.texto }).select("id");
      if (r.error) return fallo(r.error);
    }

    // 3. Responsables (reasignación, R22).
    const { data: asignados, error: er } = await supabase.from("tarea_responsables").select("estudiante_id").eq("tarea_id", id);
    if (er) return fallo(er);
    const actualesIds = new Set((asignados ?? []).map((r) => r.estudiante_id as string));
    const nuevos = new Set(d.responsables);
    for (const quitar of [...actualesIds].filter((x) => !nuevos.has(x))) {
      const r = await supabase.from("tarea_responsables").delete().eq("tarea_id", id).eq("estudiante_id", quitar).select("estudiante_id");
      if (r.error) return fallo(r.error);
    }
    for (const poner of [...nuevos].filter((x) => !actualesIds.has(x))) {
      const r = await supabase.from("tarea_responsables").insert({ tarea_id: id, estudiante_id: poner }).select("estudiante_id");
      if (r.error) return fallo(r.error);
    }
    return { ok: true, datos: undefined };
  } finally {
    await supabase.rpc("liberar_bloqueo_tarea", { p_tarea: id });
  }
}

/** Elimina una tarea. La base de datos rechaza las que tienen responsables, actividad o están terminadas (R17, R19). */
export async function eliminarTarea(supabase: SupabaseClient, id: string): Promise<ResultadoEscritura> {
  const r = await supabase.from("tareas").delete().eq("id", id).select("id");
  if (r.error) return fallo(r.error);
  if (!r.data?.length) return { ok: false, codigo: "permiso", mensaje: "No se encontró la tarea o no tienes acceso a ella." };
  return { ok: true, datos: undefined };
}
