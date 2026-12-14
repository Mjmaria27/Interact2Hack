import { calcularEstado } from "./estado";

type DatosEstado = {
  vence_en: string;
  terminada_en: string | null;
  cantidadResponsables: number;
  iniciada_en?: string | null;
  tiene_actividad?: boolean;
};

export function calcularEstadoTarea(tarea: DatosEstado, ahora: Date = new Date()) {
  return calcularEstado(
    {
      terminada: tarea.terminada_en !== null,
      venceEn: tarea.vence_en,
      tieneResponsables: tarea.cantidadResponsables > 0,
      iniciadaEn: tarea.iniciada_en,
      tieneActividad: tarea.tiene_actividad,
    },
    ahora,
  );
}
