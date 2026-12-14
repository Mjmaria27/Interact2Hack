"use client";
import Link from "next/link";
import { useState } from "react";
import type { EstadoTarea } from "@/domain/tipos";
import { textoEstado } from "@/components/ui/EstadoBadge";
import { Avance, categorias } from "@/components/ui/Estados";

type Ficha = {
  id: string;
  estado: EstadoTarea;
  descripcion: string;
  lugar: string;
  fechaHora: string;
  venceEn: string;
  iniciada: boolean;
  marcados: number;
  total: number;
  bloqueada: boolean;
};
export function protegerBorrador(evento: { preventDefault: () => void }) {
  if (
    document.querySelector("[data-borrador=true]") &&
    !window.confirm("Tienes cambios sin guardar. ¿Descartarlos?")
  ) {
    evento.preventDefault();
    return false;
  }
  return true;
}
export function Volver() {
  return (
    <Link className="back" href="/estudiante" onNavigate={protegerBorrador}>
      ‹ Mis tareas
    </Link>
  );
}
export function Bandeja({ tareas, actual }: { tareas: Ficha[]; actual?: string }) {
  const [grupo, elegir] = useState<EstadoTarea | null>(null);
  const visibles = grupo ? tareas.filter((t) => t.estado === grupo) : tareas;
  return (
    <section className="listpane" aria-label="Bandeja de tareas">
      <h2>Bandeja de tareas</h2>
      <div className="filtros">
        {(["vencida", "por_vencer", "pendiente", "en_ejecucion", "terminada"] as const).map((e) => (
          <button key={e} data-estado={e} aria-pressed={grupo === e} onClick={() => elegir(e)}>
            <span className="dot" />
            <strong>{categorias[e]}</strong>
            <span className="counter">{tareas.filter((t) => t.estado === e).length}</span>
          </button>
        ))}
      </div>
      <div className="cabecera-lista">
        <h3 aria-live="polite">Mis tareas · {visibles.length}</h3>
        <button type="button" aria-pressed={grupo === null} onClick={() => elegir(null)}>
          Todas
        </button>
      </div>
      <div className="category-tasks">
        {visibles.map((t) => (
          <Link
            className="task"
            prefetch={false}
            data-estado={t.estado}
            href={"/estudiante/tareas/" + t.id}
            key={t.id}
            aria-current={actual === t.id ? "page" : undefined}
            onNavigate={protegerBorrador}
          >
            <div className="line">
              <span className="status">{textoEstado(t.estado)}</span>
              <span className="abrir">Ver detalle →</span>
            </div>
            <strong>{t.descripcion}</strong>
            {t.estado === "por_vencer" && <span>{t.iniciada ? "En ejecución" : "Pendiente"}</span>}
            <time className="muted" dateTime={t.venceEn}>
              Plazo · {t.fechaHora}
            </time>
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
          <p className="empty" role="status">
            {tareas.length ? "No hay tareas en este estado." : "Aún no tienes tareas asignadas."}
          </p>
        )}
      </div>
    </section>
  );
}
