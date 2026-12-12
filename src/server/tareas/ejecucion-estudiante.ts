import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  respuestaConfirmarTarea,
  respuestaGuardarAvance,
  type FalloEscrituraTarea,
  type ResultadoEscritura,
  type SolicitudEscrituraTarea,
} from "@/domain/ejecucion-tarea";

const fallosPorCodigo: Readonly<Partial<Record<string, FalloEscrituraTarea["estado"]>>> = {
  P0801: "sin_asignacion",
  P0802: "terminada",
  P0803: "vencida_sin_inicio",
  P0804: "datos_invalidos",
  P0805: "conflicto",
  P0806: "pasos_pendientes",
  P0807: "inicio_no_verificable",
  "42501": "sin_asignacion",
};

/** Llama a la operación con el cliente de la sesión. La RPC autoriza y valida la escritura. */
export async function ejecutarEscrituraEstudiante(
  supabase: SupabaseClient,
  solicitud: SolicitudEscrituraTarea,
): Promise<ResultadoEscritura> {
  const confirmar = solicitud.operacion === "confirmar";
  const { data, error } = await supabase.rpc(
    confirmar ? "confirmar_tarea_estudiante" : "guardar_avance_estudiante",
    {
      p_tarea: solicitud.tareaId,
      p_pasos: solicitud.pasos,
      ...(solicitud.observaciones && { p_observaciones: solicitud.observaciones }),
    },
  );
  if (error) {
    return {
      estado: Object.hasOwn(fallosPorCodigo, error.code)
        ? fallosPorCodigo[error.code] ?? "error_recuperable"
        : "error_recuperable",
    };
  }

  const respuesta = (confirmar ? respuestaConfirmarTarea : respuestaGuardarAvance).safeParse(data);
  if (!respuesta.success || respuesta.data.progreso.tareaId !== solicitud.tareaId) {
    return { estado: "error_recuperable" };
  }
  return respuesta.data;
}
