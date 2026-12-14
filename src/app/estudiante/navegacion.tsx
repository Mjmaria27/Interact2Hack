"use client";
import Link from "next/link";
import { useState } from "react";
import type { EstadoTarea } from "@/domain/tipos";
import { Avance, categorias } from "@/components/ui/Estados";

type Ficha = {
  id: string;
  estado: EstadoTarea;
  descripcion: string;
  lugar: string;
  marcados: number;
  total: number;
  bloqueada: boolean;
};
function protegerBorrador(evento: { preventDefault: () => void }) {
  if (
    document.querySelector("[data-borrador=true]") &&
    !window.confirm("Tienes cambios sin guardar. ¿Descartarlos?")
  )
    evento.preventDefault();
}
export function Volver() {
  return (
    <Link className="back" href="/estudiante" onNavigate={protegerBorrador}>
      ‹ Mis tareas
    </Link>
  );
}
export function Bandeja({
  tareas,
  actual,
  estado,
}: {
  tareas: Ficha[];
  actual?: string;
  estado: EstadoTarea;
}) {
  const [grupo, elegir] = useState(estado);
  const visibles = tareas.filter((t) => t.estado === grupo);
  return (
    <section className="listpane" aria-label="Bandeja de tareas">
      <h2>Bandeja de tareas</h2>
      <div className="filtros">
        {(["vencida", "por_vencer", "en_ejecucion", "terminada"] as const).map((e) => (
          <button key={e} data-estado={e} aria-pressed={grupo === e} onClick={() => elegir(e)}>
            <span className="dot" />
            <strong>{categorias[e]}</strong>
            <span className="counter">{tareas.filter((t) => t.estado === e).length}</span>
          </button>
        ))}
      </div>
      <div className="category-tasks">
        {visibles.map((t) => (
          <Link
            className="task"
            href={"/estudiante/tareas/" + t.id}
            key={t.id}
            aria-current={actual === t.id ? "page" : undefined}
            onNavigate={protegerBorrador}
          >
            <strong>{t.descripcion}</strong>
            <div className="taskmeta muted">
              <span>{t.lugar}</span>
              <span>
                {t.marcados}/{t.total} pasos
              </span>
            </div>
            <Avance cantidad={t.marcados} total={t.total} />
            {t.bloqueada && <span className="muted">Bloqueada</span>}
          </Link>
        ))}
        {!visibles.length && (
          <p role="status">
            {tareas.length ? "No hay tareas en este estado." : "Aún no tienes tareas asignadas."}
          </p>
        )}
      </div>
    </section>
  );
}
