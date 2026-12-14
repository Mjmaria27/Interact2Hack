"use client";
import { useState } from "react";
import { categorias } from "@/components/ui/Estados";
import { ORDEN_ESTADOS } from "@/domain/estado";

import { TarjetaTablero, type Ficha } from "./TarjetaTablero";
export function GestionTareas({ tareas, inicial }: { tareas: Ficha[]; inicial?: string }) {
  const [estado, filtrar] = useState<string>(ORDEN_ESTADOS.find((e) => e === inicial) ?? "");
  const [texto, buscar] = useState("");
  const lista = tareas.filter(
    (t) =>
      (!estado || t.estado === estado) &&
      [t.descripcion, t.lugar, ...t.responsables]
        .join(" ")
        .toLowerCase()
        .includes(texto.trim().toLowerCase()),
  );
  return (
    <section className="gestion">
      <div className="section">
        <h2 aria-live="polite">
          {lista.length} {lista.length === 1 ? "tarea" : "tareas"}
        </h2>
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
    </section>
  );
}
