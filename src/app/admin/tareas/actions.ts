"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validarTarea } from "@/domain/tarea-form";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { actualizarTarea, crearTarea, eliminarTarea } from "@/server/tareas-escritura";

export type EstadoFormulario = {
  errores?: Record<string, string>;
  mensaje?: string;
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

  const r = await crearTarea(await crearClienteServidor(), v.datos);
  if (!r.ok) return { mensaje: r.mensaje, valores };
  revalidatePath("/admin");
  revalidatePath("/estudiante");
  redirect("/admin?aviso=creada");
}

/** Editar y reasignar (R18, R22). La RPC exige el bloqueo vigente adquirido al abrir la edición. */
export async function actualizarTareaAccion(id: string, _previo: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  await requerirRol(...ROLES_ADMIN);
  const entrada = leerFormulario(fd);
  const valores = { descripcion: entrada.descripcion, lugar: entrada.lugar, vence: entrada.vence };
  const v = validarTarea(entrada);
  if (!v.ok) return { errores: v.errores, valores };

  const r = await actualizarTarea(await crearClienteServidor(), id, v.datos);
  if (!r.ok) return { mensaje: r.mensaje, valores };
  revalidatePath("/admin");
  revalidatePath(`/admin/tareas/${id}`);
  revalidatePath("/estudiante");
  revalidatePath(`/estudiante/tareas/${id}`);
  redirect(`/admin/tareas/${id}?aviso=guardada`);
}

/** Eliminar (R17, R19): la base de datos decide; si rechaza, se vuelve al detalle con el motivo. */
export async function eliminarTareaAccion(id: string): Promise<void> {
  await requerirRol(...ROLES_ADMIN);
  const r = await eliminarTarea(await crearClienteServidor(), id);
  if (!r.ok) redirect(`/admin/tareas/${id}?error=${encodeURIComponent(r.mensaje)}`);
  revalidatePath("/admin");
  redirect("/admin?aviso=eliminada");
}
