import type { ReactNode } from "react";
import type { EstadoTarea } from "@/domain/tipos";
import {
  IconoAlerta,
  IconoCheck,
  IconoProgreso,
  IconoReloj,
  IconoUsuarioVacio,
} from "./iconos";

const ESTADOS: Record<EstadoTarea, { texto: string; clase: string; icono: ReactNode }> = {
  vencida: { texto: "Vencida", clase: "vencida", icono: <IconoAlerta /> },
  por_vencer: { texto: "Por vencer", clase: "por-vencer", icono: <IconoReloj /> },
  pendiente: { texto: "Pendiente", clase: "pendiente", icono: <IconoReloj /> },
  en_ejecucion: { texto: "En ejecución", clase: "en-ejecucion", icono: <IconoProgreso /> },
  sin_asignar: { texto: "Sin asignar", clase: "sin-asignar", icono: <IconoUsuarioVacio /> },
  terminada: { texto: "Terminada", clase: "terminada", icono: <IconoCheck /> },
};

export const textoEstado = (estado: EstadoTarea) => ESTADOS[estado].texto;

/** Chip de estado con punto, icono y texto a la vez: el estado nunca depende solo del color (D-09). */
export function EstadoBadge({ estado }: { estado: EstadoTarea }) {
  const e = ESTADOS[estado];
  return (
    <span className={`i2h-chip i2h-chip--${e.clase}`}>
      <span className="i2h-chip__punto" aria-hidden="true" />
      {e.icono}
      <span>{e.texto}</span>
    </span>
  );
}
