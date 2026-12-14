"use client";

import { IconoCheck, IconoGuion } from "./iconos";

export type PasoChecklist = {
  id: string;
  texto: string;
  marcado: boolean;
  /** Nombre de quien lo marcó (R24, R39, R46). */
  marcadoPor?: string | null;
  /** Hora de marcado ya formateada; solo se muestra si S-20 se confirma (A-24). */
  hora?: string | null;
  /** Pasos marcados por otro responsable, o tarea terminada: la casilla queda bloqueada (R46, R29). */
  bloqueado?: boolean;
  /** El estado de esta casilla difiere del progreso registrado. */
  sinGuardar?: boolean;
};

/**
 * Texto de autoría de un paso. No inventa autores: un paso marcado sin autor informado dice solo «Marcado»;
 * «Sin marcar» se reserva para los pasos no marcados. La hora solo aparece si hay autor y S-20 se confirma.
 */
const autoria = (p: PasoChecklist) =>
  p.marcado
    ? p.marcadoPor
      ? `Marcado por ${p.marcadoPor}${p.hora ? ` · ${p.hora}` : ""}`
      : "Marcado"
    : null;

/**
 * Checklist interactivo del estudiante (DESIGN.md §5.2). Presentacional: guardar y confirmar los cambios
 * es responsabilidad de SPEC-08. `<input type="checkbox">` nativo dentro de su `<label>`; toda la fila es tocable.
 * El primer paso sin marcar se destaca con «Siguiente» (ayuda visual, no impone orden).
 */
export function ChecklistEstudiante({
  pasos,
  onCambiar,
  etiqueta = "Pasos de la tarea",
}: {
  pasos: PasoChecklist[];
  onCambiar: (id: string, marcado: boolean) => void;
  etiqueta?: string;
}) {
  const siguiente = pasos.find((p) => !p.marcado)?.id;
  return (
    <ul className="i2h-checklist" aria-label={etiqueta}>
      {pasos.map((p) => {
        const esSiguiente = p.id === siguiente;
        return (
          <li key={p.id}>
            <label
              className={`i2h-paso i2h-paso--interactivo${esSiguiente ? " i2h-paso--siguiente" : ""}`}
            >
              <input
                type="checkbox"
                className="i2h-casilla"
                checked={p.marcado}
                disabled={p.bloqueado}
                onChange={(e) => onCambiar(p.id, e.target.checked)}
              />
              <span className="i2h-paso__texto">
                {esSiguiente && <span className="i2h-paso__siguiente">Siguiente</span>}
                <span>{p.texto}</span>
                {p.marcadoPor && <span className="i2h-paso__autoria">{autoria(p)}</span>}
                {p.sinGuardar && (
                  <span className="i2h-paso__autoria">
                    {p.marcado ? "Marca sin guardar" : "Desmarcado sin guardar"}
                  </span>
                )}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Checklist de solo lectura (administrador y tareas terminadas; R47, S-27, D-13). Lista semántica sin checkboxes,
 * botones ni elementos enfocables; el estado se dice en texto.
 */
export function ChecklistLectura({
  pasos,
  etiqueta = "Pasos de la tarea",
}: {
  pasos: PasoChecklist[];
  etiqueta?: string;
}) {
  return (
    <ul className="i2h-checklist" aria-label={etiqueta}>
      {pasos.map((p) => (
        <li
          key={p.id}
          className={`i2h-paso i2h-paso--lectura${p.marcado ? " i2h-paso--marcado" : ""}`}
        >
          {p.marcado ? <IconoCheck /> : <IconoGuion />}
          <span className="i2h-paso__texto">
            <span>{p.texto}</span>
            <span className="i2h-paso__autoria">{autoria(p) ?? "Sin marcar"}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
