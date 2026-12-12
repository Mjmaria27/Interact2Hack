import { createRoot } from "react-dom/client";
import { ChecklistBorrador } from "@/app/estudiante/tareas/[id]/checklist-borrador";
import type { BaseEjecucion, LecturaEjecucion } from "@/app/estudiante/tareas/[id]/borrador-checklist";
import type { ResultadoEscritura, SolicitudEscrituraTarea } from "@/domain/ejecucion-tarea";

const tareaId = "74a3ce62-b9c2-4c17-a5dd-aa949ae9df09";
const marcadoEn = "2026-12-11T10:00:00Z";
const base: BaseEjecucion = {
  pasos: [
    { id: "eaabf15b-6fc3-40bd-9555-c4ec8d6cc740", orden: 1, texto: "Abrir la sala", marcadoEn, marcadoPor: "Luis", marcaPropia: false },
    { id: "8da00e11-2df5-448b-9763-04390c6cb338", orden: 2, texto: "Preparar el material", marcadoEn: null, marcadoPor: null, marcaPropia: false },
  ],
  observaciones: null,
  venceEn: new Date(Date.now() + 3_600_000).toISOString(),
  vencida: false,
  bloqueo: null,
  escrituraDisponible: true,
};
const solicitudes: SolicitudEscrituraTarea[] = [];
let resolver: ((respuesta: ResultadoEscritura) => void) | null = null;
let lectura: LecturaEjecucion = { estado: "consultada", base };

function escribir(solicitud: SolicitudEscrituraTarea) {
  solicitudes.push(solicitud);
  return new Promise<ResultadoEscritura>((resolve) => { resolver = resolve; });
}

Object.assign(window, {
  spec08: {
    tareaId, marcadoEn, base, solicitudes,
    responder: (respuesta: ResultadoEscritura) => resolver?.(respuesta),
    cambiarLectura: (valor: LecturaEjecucion) => { lectura = valor; },
  },
});

createRoot(document.getElementById("raiz")!).render(
  <div className="estudiante">
    <main className="i2h-pagina estudiante-detalle">
      <h1>Preparar la sala de trabajo</h1>
      <section className="estudiante-bloque" aria-label="Pasos de la tarea">
        <ChecklistBorrador
          tareaId={tareaId}
          titulo="Preparar la sala de trabajo"
          inicial={base}
          escribirAction={escribir}
          consultarAction={async () => lectura}
        />
      </section>
    </main>
  </div>,
);
