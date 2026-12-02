import Link from "next/link";
import type { EstadoTarea } from "@/domain/tipos";
import { EstadoBadge, textoEstado } from "@/components/ui/EstadoBadge";
import { IconoLugar, IconoPersona } from "@/components/ui/iconos";
import { Progreso } from "@/components/ui/Progreso";

/**
 * Tarjeta de tarea del tablero del administrador (variante densa de DESIGN.md §5.1): estado y vencimiento arriba,
 * título, tiempo relativo, una línea de lugar y otra de responsables, y avance. Presentacional: todo llega calculado.
 */
export function TarjetaTablero({
  href,
  titulo,
  estado,
  hora,
  dia,
  tiempoRelativo,
  lugar,
  responsables,
  pasosMarcados,
  pasosTotales,
}: {
  href: string;
  titulo: string;
  estado: EstadoTarea;
  hora: string;
  /** «Hoy», «Mañana», «3 dic»… */
  dia: string;
  tiempoRelativo: string;
  lugar: string;
  /** `null` o vacío = «Sin responsables» (R39), en cualquier estado. */
  responsables: string | null;
  pasosMarcados: number;
  pasosTotales: number;
}) {
  return (
    <Link
      href={href}
      className={`i2h-tt i2h-tt--${estado.replace("_", "-")}`}
      aria-label={`${titulo}, ${textoEstado(estado)}, ${dia} ${hora}`}
    >
      <span className="i2h-tt__cabeza">
        <EstadoBadge estado={estado} />
        <span className="i2h-tt__venc">
          <span className="i2h-tt__hora">{hora}</span>
          <span className="i2h-tt__dia">{dia}</span>
        </span>
      </span>
      <span className="i2h-tt__titulo">{titulo}</span>
      <span className="i2h-tt__relativo">{tiempoRelativo}</span>
      <span className="i2h-tt__datos">
        <span className="i2h-tt__dato">
          <IconoLugar />
          <span>{lugar}</span>
        </span>
        <span className="i2h-tt__dato">
          <IconoPersona />
          <span>{responsables ? responsables : "Sin responsables"}</span>
        </span>
      </span>
      <Progreso marcados={pasosMarcados} total={pasosTotales} sinBarra={estado === "terminada"} />
    </Link>
  );
}
