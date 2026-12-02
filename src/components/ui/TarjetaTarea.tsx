import Link from "next/link";
import type { EstadoTarea } from "@/domain/tipos";
import { EstadoBadge, textoEstado } from "./EstadoBadge";
import { IconoLugar, IconoPersona } from "./iconos";
import { Progreso } from "./Progreso";

/**
 * Tarjeta resumida de tarea (DESIGN.md §5.1). Es presentacional: el estado, la hora y el tiempo relativo
 * llegan ya calculados (SPEC-05). Toda la tarjeta es un único enlace con nombre accesible compuesto.
 */
export function TarjetaTarea({
  href,
  titulo,
  estado,
  hora,
  tiempoRelativo,
  lugar,
  responsables,
  pasosMarcados,
  pasosTotales,
}: {
  href: string;
  titulo: string;
  estado: EstadoTarea;
  /** Hora de vencimiento ya formateada, p. ej. «14:30». */
  hora: string;
  /** p. ej. «Vence en 12 min» o «Venció hace 5 min». */
  tiempoRelativo: string;
  lugar: string;
  /** Texto de responsables; `null` o vacío = «Sin responsables» (R39, D-14). Estudiante: «Tú» o «Tú y N más». */
  responsables: string | null;
  pasosMarcados: number;
  pasosTotales: number;
}) {
  const terminada = estado === "terminada";
  const clase = estado.replace("_", "-");
  return (
    <Link
      href={href}
      className={`i2h-tarjeta i2h-tarjeta--${clase}`}
      aria-label={`${titulo}, ${textoEstado(estado)}, ${hora}`}
    >
      <EstadoBadge estado={estado} />
      <div className="i2h-tarjeta__tiempo">
        <span className="i2h-tarjeta__hora">{hora}</span>
        <span className="i2h-tarjeta__relativo">{tiempoRelativo}</span>
      </div>
      <span className="i2h-tarjeta__titulo">{titulo}</span>
      <span className="i2h-tarjeta__dato">
        <IconoLugar />
        <span>{lugar}</span>
      </span>
      <span className="i2h-tarjeta__dato">
        <IconoPersona />
        <span>{responsables ? responsables : "Sin responsables"}</span>
      </span>
      <Progreso marcados={pasosMarcados} total={pasosTotales} sinBarra={terminada} />
    </Link>
  );
}
