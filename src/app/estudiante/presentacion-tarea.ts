import { calcularEstadoTarea } from "@/domain/estado-tarea";
import type { Tarea, TareaPaso } from "@/domain/tipos";

const zonaHoraria = { timeZone: "America/Guayaquil" };
const hora = new Intl.DateTimeFormat("es-EC", {
  ...zonaHoraria,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const fechaHora = new Intl.DateTimeFormat("es-EC", {
  ...zonaHoraria,
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
});
const relativo = new Intl.RelativeTimeFormat("es-EC", { style: "short" });

export function presentarTareaAsignada(tarea: Tarea & { pasos: TareaPaso[] }, ahora: Date) {
  const vencimiento = new Date(tarea.vence_en);
  // La consulta garantiza que al menos el estudiante actual es responsable.
  const estado = calcularEstadoTarea({ ...tarea, cantidadResponsables: 1 }, ahora);
  const minutos = (vencimiento.getTime() - ahora.getTime()) / 60_000;

  let tiempoRelativo = "Tarea completada";
  if (estado !== "terminada") {
    if (minutos <= 0 && minutos > -1) {
      tiempoRelativo = "Acaba de vencer";
    } else {
      const unidad = Math.abs(minutos) >= 1440 ? "day" : Math.abs(minutos) >= 60 ? "hour" : "minute";
      const factor = { day: 1440, hour: 60, minute: 1 }[unidad];
      const cantidad = Math.ceil(minutos / factor);
      const prefijo = minutos > 0 ? "Vence" : "Venció";
      tiempoRelativo = `${prefijo} ${relativo.format(cantidad, unidad)}`;
    }
  }

  return {
    estado,
    hora: hora.format(vencimiento),
    fechaHora: fechaHora.format(vencimiento),
    tiempoRelativo,
    pasosMarcados: tarea.pasos.filter((paso) => paso.marcado_en !== null).length,
  };
}
