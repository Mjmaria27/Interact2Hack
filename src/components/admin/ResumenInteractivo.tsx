"use client";

import { useState, type ReactNode } from "react";
import type { EstadoTarea } from "@/domain/tipos";
import {
  IconoAlerta,
  IconoCheck,
  IconoChevron,
  IconoProgreso,
  IconoReloj,
  IconoUsuarioVacio,
} from "@/components/ui/iconos";

const META: Record<EstadoTarea, { etiqueta: string; titulo: string; clase: string; icono: ReactNode; vacio: string }> = {
  vencida: { etiqueta: "Vencidas", titulo: "Vencidas", clase: "vencida", icono: <IconoAlerta />, vacio: "No hay tareas vencidas." },
  por_vencer: {
    etiqueta: "Por vencer",
    titulo: "Por vencer · 30 min o menos",
    clase: "por-vencer",
    icono: <IconoReloj />,
    vacio: "No hay tareas por vencer.",
  },
  en_ejecucion: { etiqueta: "En ejecución", titulo: "En ejecución", clase: "en-ejecucion", icono: <IconoProgreso />, vacio: "No hay tareas en ejecución." },
  sin_asignar: { etiqueta: "Sin asignar", titulo: "Sin asignar", clase: "sin-asignar", icono: <IconoUsuarioVacio />, vacio: "No hay tareas sin asignar." },
  terminada: { etiqueta: "Terminadas", titulo: "Terminadas", clase: "terminada", icono: <IconoCheck />, vacio: "No hay tareas terminadas." },
};

const ORDEN: EstadoTarea[] = ["vencida", "por_vencer", "en_ejecucion", "sin_asignar", "terminada"];

/**
 * Resumen interactivo del tablero (decisión del equipo; ver SPEC-05.md): cuatro columnas —«Requieren atención»
 * (vencidas y por vencer, dos indicadores independientes), en ejecución, sin asignar y terminadas— cuyos
 * indicadores despliegan u ocultan su lista de tareas. «Requieren atención» es solo una agrupación visual:
 * los estados siguen siendo los cinco del PRD (R31). Solo una lista está abierta a la vez; se abre primero la de
 * vencidas si existen (prioridad de R37). Cada indicador es un botón nativo con aria-expanded y aria-controls.
 * El contenido de cada lista llega ya renderizado desde el servidor (`paneles`), con enlace al detalle.
 */
export function ResumenInteractivo({
  conteo,
  paneles,
}: {
  conteo: Record<EstadoTarea, number>;
  paneles: Record<EstadoTarea, ReactNode>;
}) {
  const [abierto, setAbierto] = useState<EstadoTarea | null>(() => ORDEN.find((e) => conteo[e] > 0) ?? null);

  const indicador = (e: EstadoTarea) => {
    const m = META[e];
    const activo = abierto === e;
    return (
      <button
        key={e}
        type="button"
        id={`kpi-${m.clase}`}
        className={`i2h-kpi i2h-kpi--${m.clase}`}
        aria-expanded={activo}
        aria-controls={`panel-${m.clase}`}
        onClick={() => setAbierto(activo ? null : e)}
      >
        <span className="i2h-kpi__fila">
          <span
            className="i2h-chip__punto"
            style={{ ["--i2h-chip-color" as string]: `var(--i2h-st-${m.clase})` }}
            aria-hidden="true"
          />
          {m.icono}
          <span>{m.etiqueta}</span>
        </span>
        <span className="i2h-kpi__pie">
          <span className="i2h-kpi__cifra">{conteo[e]}</span>
          <span className="i2h-kpi__chevron" aria-hidden="true">
            <IconoChevron />
          </span>
        </span>
      </button>
    );
  };

  return (
    <>
      <div className="i2h-kpis">
        <div className="i2h-kpis__atencion" role="group" aria-labelledby="kpis-atencion">
          <p className="i2h-kpis__titulo" id="kpis-atencion">
            Requieren atención
          </p>
          <div className="i2h-kpis__par">
            {indicador("vencida")}
            {indicador("por_vencer")}
          </div>
        </div>
        {indicador("en_ejecucion")}
        {indicador("sin_asignar")}
        {indicador("terminada")}
      </div>

      {ORDEN.map((e) => {
        const m = META[e];
        return (
          <section
            key={e}
            id={`panel-${m.clase}`}
            className={`i2h-region i2h-region--${m.clase}`}
            aria-labelledby={`kpi-${m.clase}`}
            hidden={abierto !== e}
          >
            <h2 className="i2h-region__titulo">
              {m.titulo} ({conteo[e]})
            </h2>
            {conteo[e] > 0 ? paneles[e] : <p className="i2h-meta">{m.vacio}</p>}
          </section>
        );
      })}
    </>
  );
}
