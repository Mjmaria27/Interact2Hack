import "server-only";

import { crearClienteServidor } from "@/server/supabase/server";
import type { Tarea, TareaPaso } from "@/domain/tipos";

type TareaEstudiante = Tarea & {
  pasos: TareaPaso[];
  // Las columnas se devuelven cuando se despliegue la migración.
  iniciada_en?: string | null;
  indicaciones_admin?: string | null;
};

async function consultarTareasAsignadas(estudianteId: string) {
  const supabase = await crearClienteServidor();

  // Filtra la asignación propia en la misma lectura que la tarea y sus pasos.
  // Supabase aplica RLS a las tres tablas con la sesión del estudiante.
  const consulta = supabase
    .from("tareas")
    .select("*, asignacion:tarea_responsables!inner(), pasos:tarea_pasos(*)")
    .eq("asignacion.estudiante_id", estudianteId)
    .order("orden", { referencedTable: "pasos", ascending: true });

  return { consulta };
}

export async function obtenerTareasEstudiante(estudianteId: string): Promise<TareaEstudiante[]> {
  const { consulta } = await consultarTareasAsignadas(estudianteId);
  const { data, error } = await consulta.order("vence_en").order("id");
  if (error) throw new Error("No se pudieron cargar las tareas asignadas.");
  return data;
}

export async function obtenerTareaEstudiante(
  estudianteId: string,
  id: string,
): Promise<TareaEstudiante | null> {
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) return null;

  const { consulta } = await consultarTareasAsignadas(estudianteId);
  const { data, error } = await consulta.eq("id", id).maybeSingle();
  if (error) throw new Error("No se pudo cargar el detalle de la tarea.");
  return data;
}
