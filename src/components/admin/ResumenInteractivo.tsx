"use client";
import { useState } from "react";
import { categorias } from "@/components/ui/Estados";
import { ORDEN_ESTADOS } from "@/domain/estado";
import type { EstadoTarea } from "@/domain/tipos";
import { TarjetaTablero, type Ficha } from "./TarjetaTablero";
export function ResumenInteractivo({ tareas, todas }: { tareas: Ficha[]; todas: boolean }) {
  const [estado, filtrar] = useState(todas ? "" : (tareas[0]?.estado ?? "vencida"));
  const [texto, buscar] = useState("");
  const lista = tareas.filter(
    (t) =>
      (!estado || t.estado === estado) &&
      [t.descripcion, t.lugar, ...t.responsables]
        .join(" ")
        .toLowerCase()
        .includes(texto.trim().toLowerCase()),
  );
  const contar = (e: EstadoTarea) => tareas.filter((t) => t.estado === e).length;
  const cerca = contar("por_vencer");
  function indicador(e: EstadoTarea) {
    return (
      <button
        key={e}
        data-estado={e}
        aria-pressed={estado === e}
        onClick={() => filtrar(estado === e ? "" : e)}
      >
        <span>{categorias[e]}</span>
        <span className="number">{contar(e)}</span>
      </button>
    );
  }
  return (
    <>
      <div className="summary">
        <div className="metric">
          <span className="muted">REQUIEREN ATENCIÓN</span>
          <div className="split">
            {indicador("vencida")}
            {indicador("por_vencer")}
          </div>
        </div>
        {ORDEN_ESTADOS.slice(2).map((e) => (
          <div className="metric" key={e}>
            {indicador(e)}
          </div>
        ))}
      </div>
      {cerca > 0 && (
        <div className="alert">
          ◷ {cerca === 1 ? "Una tarea vence" : cerca + " tareas vencen"} en los próximos 30 minutos.
        </div>
      )}
      <div className="section">
        <h2>{categorias[estado as EstadoTarea] ?? "Todas las tareas"}</h2>
        <div className="tools">
          <input
            type="search"
            aria-label="Buscar tarea"
            placeholder="Buscar tarea…"
            value={texto}
            onChange={(e) => buscar(e.target.value)}
          />
          <select aria-label="Filtrar estado" value={estado} onChange={(e) => filtrar(e.target.value)}>
            <option value="">Todas las tareas</option>
            {ORDEN_ESTADOS.map((e) => (
              <option key={e} value={e}>
                {categorias[e]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {lista.map((t) => (
        <TarjetaTablero key={t.id} t={t} />
      ))}
      {!lista.length && (
        <div role="status" className="empty">
          No hay tareas para mostrar.
        </div>
      )}
    </>
  );
}
