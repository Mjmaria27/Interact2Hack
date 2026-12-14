"use server";

import { revalidatePath } from "next/cache";
import { validarSolicitudEscritura, type ResultadoEscritura } from "@/domain/ejecucion-tarea";
import { obtenerPerfilActual } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { ejecutarEscrituraEstudiante } from "@/server/tareas/ejecucion-estudiante";
import { obtenerTareaEstudiante } from "@/server/tareas/estudiantes";
import { baseEjecucionEstudiante } from "@/server/tareas/lectura-ejecucion";
import type { LecturaEjecucion } from "./[id]/borrador-checklist";

export async function escribirTareaEstudiante(entrada: unknown): Promise<ResultadoEscritura> {
  const solicitud = validarSolicitudEscritura(entrada);
  if (!solicitud.success) return { estado: "datos_invalidos" };

  let resultado: ResultadoEscritura;
  try {
    resultado = await ejecutarEscrituraEstudiante(await crearClienteServidor(), solicitud.data);
  } catch {
    return { estado: "error_recuperable" };
  }

  if (resultado.estado === "guardada" || resultado.estado === "confirmada") {
    revalidatePath("/estudiante");
    revalidatePath(`/estudiante/tareas/${solicitud.data.tareaId}`);
    revalidatePath("/admin");
    revalidatePath(`/admin/tareas/${solicitud.data.tareaId}`);
  }
  return resultado;
}

/** Lee el progreso actual sin recargar la pantalla ni descartar el borrador. */
export async function consultarEjecucionEstudiante(tareaId: string): Promise<LecturaEjecucion> {
  try {
    const perfil = await obtenerPerfilActual();
    if (!perfil || perfil.rol !== "estudiante") return { estado: "sin_asignacion" };
    const tarea = await obtenerTareaEstudiante(perfil.id, tareaId);
    return tarea
      ? { estado: "consultada", base: baseEjecucionEstudiante(tarea, perfil.id, new Date()) }
      : { estado: "sin_asignacion" };
  } catch {
    return { estado: "error_recuperable" };
  }
}

export async function registrarApertura(id: string) {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "estudiante") return false;
  const db = await crearClienteServidor();
  const { error } = await db.rpc("abrir_tarea_estudiante", { p_tarea: id });
  if (error) return false;
  revalidatePath("/estudiante", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/tareas/" + id);
  return true;
}

export async function marcarLeida(id: string) {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "estudiante") return false;
  const db = await crearClienteServidor();
  const { data, error } = await db.rpc("leer_aviso", { p_aviso: id });
  if (error || data !== true) return false;
  revalidatePath("/estudiante", "layout");
  return true;
}
