"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ValoresIniciales } from "@/components/admin/FormularioTarea";
import { isoADatetimeLocal } from "@/domain/formato";
import { lugarPermitido } from "@/domain/ubicacion-horario";
import { validarTarea } from "@/domain/tarea-form";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { actualizarTarea, crearTarea, eliminarTarea, gestionarBloqueoTarea } from "@/server/tareas-escritura";
import { obtenerTarea } from "@/server/tareas";

export type EstadoFormulario = {
  destino?: string;
  errores?: Record<string, string>;
  mensaje?: string;
  bloqueoPerdido?: boolean;
  /** Valores enviados, para no perder lo escrito cuando el servidor rechaza la operación. */
  valores?: { descripcion: string; lugar: string; vence: string };
};

/** Convierte el FormData del formulario en la entrada que valida `validarTarea` (mismo esquema que la interfaz). */
function leerFormulario(fd: FormData) {
  let pasos: unknown = [];
  try {
    pasos = JSON.parse(String(fd.get("pasos") ?? "[]"));
  } catch {
    pasos = null; // JSON roto: el esquema lo rechaza como «pasos» no válidos
  }
  return {
    descripcion: String(fd.get("descripcion") ?? ""),
    lugar: String(fd.get("lugar") ?? ""),
    vence: String(fd.get("vence") ?? ""),
    pasos,
    responsables: fd.getAll("responsables").map(String),
  };
}

const ROLES_ADMIN = ["super_admin", "administrador"] as const;

/** Crear tarea (M5, M6). Valida en el servidor, crea con la sesión del usuario (RLS) y vuelve al tablero. */
export async function crearTareaAccion(_previo: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  await requerirRol(...ROLES_ADMIN);
  const entrada = leerFormulario(fd);
  const valores = { descripcion: entrada.descripcion, lugar: entrada.lugar, vence: entrada.vence };
  const v = validarTarea({ ...entrada, indicacionesAdmin: String(fd.get("indicacionesAdmin") ?? "") });
  if (!v.ok) return { errores: v.errores, valores };

  if (!lugarPermitido(v.datos.lugar)) return { errores: { lugar: "Selecciona un lugar de la lista." }, valores };
  const r = await crearTarea(await crearClienteServidor(), v.datos);
  if (!r.ok) return { mensaje: r.mensaje, valores };
  revalidatePath("/admin");
  revalidatePath("/estudiante");
  return { destino: "/admin" };
}

/** Editar y reasignar (R18, R22). La RPC exige el bloqueo vigente adquirido al abrir la edición. */
export async function actualizarTareaAccion(id: string, lista: boolean, _previo: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  await requerirRol(...ROLES_ADMIN);
  const entrada = leerFormulario(fd);
  const valores = { descripcion: entrada.descripcion, lugar: entrada.lugar, vence: entrada.vence };
  const v = validarTarea(entrada);
  if (!v.ok) return { errores: v.errores, valores };

  const token = String(fd.get("tokenBloqueo") ?? "");
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(token)) {
    return { mensaje: "Recupera el bloqueo de edición antes de guardar.", bloqueoPerdido: true, valores };
  }
  const supabase = await crearClienteServidor();
  if (!lugarPermitido(v.datos.lugar)) {
    // Solo se admite un lugar antiguo si coincide con el que conserva esta tarea.
    const actual = await obtenerTarea(supabase, id);
    if (!actual.ok) return { mensaje: actual.mensaje, valores };
    if (!lugarPermitido(v.datos.lugar, actual.tarea.lugar)) {
      return { errores: { lugar: "Selecciona un lugar de la lista." }, valores };
    }
  }
  const r = await actualizarTarea(supabase, id, v.datos, token);
  if (!r.ok) return { mensaje: r.mensaje, bloqueoPerdido: r.codigo === "bloqueo_perdido", valores };
  revalidatePath("/admin");
  revalidatePath(`/admin/tareas/${id}`);
  revalidatePath("/estudiante");
  revalidatePath(`/estudiante/tareas/${id}`);
  return { destino: "/admin/tareas/" + id + (lista ? "?desde=tareas" : "") };
}

export async function abrirEdicionAccion(id: string) {
  const supabase = await crearClienteServidor();
  const bloqueo = await gestionarBloqueoTarea(supabase, id, "adquirir");
  if (bloqueo.estado !== "vigente") return bloqueo;
  const lectura = await obtenerTarea(supabase, id);
  if (!lectura.ok || lectura.tarea.estado === "terminada") {
    await gestionarBloqueoTarea(supabase, id, "liberar", bloqueo.token);
    return { estado: "error" } as const;
  }
  const tarea = lectura.tarea;
  const actual: ValoresIniciales = {
    descripcion: tarea.descripcion,
    lugar: tarea.lugar,
    vence: isoADatetimeLocal(tarea.venceEn),
    pasos: tarea.pasos.map((p) => ({
      id: p.id,
      texto: p.texto,
      marcado: p.marcado_por_nombre !== null,
      marcadoPor: p.marcado_por_nombre,
    })),
    responsables: [...tarea.responsableIds].sort(),
  };
  return { ...bloqueo, actual };
}

export async function renovarEdicionAccion(id: string, token: string) {
  return gestionarBloqueoTarea(await crearClienteServidor(), id, "renovar", token);
}

export async function cancelarEdicionAccion(id: string, token: string) {
  return gestionarBloqueoTarea(await crearClienteServidor(), id, "liberar", token);
}

/** Eliminar (R17, R19): la base de datos decide; si rechaza, se vuelve al detalle con el motivo. */
export async function eliminarTareaAccion(id: string): Promise<void> {
  await requerirRol(...ROLES_ADMIN);
  const r = await eliminarTarea(await crearClienteServidor(), id);
  if (!r.ok) redirect(`/admin/tareas/${id}?error=${encodeURIComponent(r.mensaje)}`);
  revalidatePath("/admin");
  redirect("/admin?aviso=eliminada");
}
