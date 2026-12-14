import "server-only";

import { bloqueoPorVencimiento } from "@/domain/ejecucion-tarea";
import type { BaseEjecucion } from "@/app/estudiante/tareas/[id]/borrador-checklist";
import { obtenerTareaEstudiante } from "./estudiantes";

type TareaAsignada = NonNullable<Awaited<ReturnType<typeof obtenerTareaEstudiante>>>;

export function baseEjecucionEstudiante(tarea: TareaAsignada, perfilId: string, ahora: Date): BaseEjecucion {
  const vencida = tarea.terminada_en === null && Date.parse(tarea.vence_en) <= ahora.getTime();
  const bloqueo = bloqueoPorVencimiento(vencida, tarea.iniciada_en, tarea.tiene_actividad);
  return {
    pasos: tarea.pasos.map((paso) => ({
      id: paso.id,
      texto: paso.texto,
      orden: paso.orden,
      marcadoEn: paso.marcado_en,
      marcadoPor: paso.marcado_por_nombre,
      marcaPropia: paso.marcado_por === perfilId,
    })),
    observaciones: tarea.observaciones,
    venceEn: tarea.vence_en,
    vencida,
    bloqueo: tarea.terminada_en ? "terminada" : bloqueo?.estado ?? null,
    escrituraDisponible: tarea.iniciada_en !== undefined,
  };
}
