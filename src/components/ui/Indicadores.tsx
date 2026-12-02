import Link from "next/link";
import { IconoAlerta, IconoReloj } from "./iconos";

/**
 * Tarjeta señal (DESIGN.md §5.7): la única superficie morada de la vista. Muestra las tareas por vencer.
 * Solo debe renderizarse si hay al menos una (no se puede cerrar mientras haya tareas por vencer).
 * `horizontal` (SPEC-05): en pantallas anchas pone el resumen a la izquierda y las tareas en columnas, para que
 * el aviso ocupe poca altura sin cambiar su contenido ni sus reglas.
 */
export function TarjetaSenal({
  cantidad,
  tareas,
  hrefTodas,
  horizontal,
  compacta,
}: {
  cantidad: number;
  /** Hasta 3 enlaces: «14:30 · Preparar aula 205». */
  tareas: { href: string; texto: string }[];
  /** Enlace «Ver las N» cuando hay más de las mostradas. */
  hrefTodas?: string;
  horizontal?: boolean;
  /** Una sola fila de poca altura (tablero compacto de SPEC-05). */
  compacta?: boolean;
}) {
  const visibles = tareas.slice(0, 3);
  return (
    <section
      className={`i2h-senal${horizontal ? " i2h-senal--horizontal" : ""}${compacta ? " i2h-senal--compacta" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Tareas por vencer"
    >
      <div className="i2h-senal__resumen">
        <span className="i2h-senal__etiqueta">Por vencer</span>
        <span className="i2h-senal__dato">
          {cantidad} {cantidad === 1 ? "tarea" : "tareas"}
        </span>
        <span className="i2h-senal__apoyo">
          {cantidad === 1 ? "Vence" : "Vencen"} en 30 minutos o menos.
        </span>
      </div>
      <ul className="i2h-senal__lista">
        {visibles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="i2h-senal__enlace">
              {t.texto}
            </Link>
          </li>
        ))}
        {hrefTodas && cantidad > visibles.length && (
          <li>
            <Link href={hrefTodas} className="i2h-senal__enlace">
              Ver las {cantidad}
            </Link>
          </li>
        )}
      </ul>
    </section>
  );
}

/** Marcador del tablero: cifra sin ceros a la izquierda, icono y texto (CR-02). */
export function Indicador({
  tipo,
  cifra,
}: {
  tipo: "vencidas" | "por_vencer";
  cifra: number;
}) {
  const vencidas = tipo === "vencidas";
  return (
    <div className="i2h-indicador">
      <span className="i2h-indicador__etiqueta">
        <span
          className="i2h-chip__punto"
          style={{ ["--i2h-chip-color" as string]: vencidas ? "var(--i2h-st-vencida)" : "var(--i2h-st-por-vencer)" }}
          aria-hidden="true"
        />
        {vencidas ? <IconoAlerta /> : <IconoReloj />}
        <span>{vencidas ? "Vencidas" : "Por vencer · 30 min o menos"}</span>
      </span>
      <span className="i2h-indicador__cifra">{cifra}</span>
      <span className="i2h-meta">En todas las tareas del tablero</span>
    </div>
  );
}
