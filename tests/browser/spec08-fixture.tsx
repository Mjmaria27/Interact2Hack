import { createRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { FormularioTarea } from "@/components/admin/FormularioTarea";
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

const destinos: string[] = [];
Object.assign(window, {
  spec08: {
    destinos,
    tareaId, marcadoEn, base, solicitudes,
    responder: (respuesta: ResultadoEscritura) => resolver?.(respuesta),
    cambiarLectura: (valor: LecturaEjecucion) => { lectura = valor; },
  },
});

const raiz = createRoot(document.getElementById("raiz")!);
raiz.render(
  <AppRouterContext.Provider value={{
    bfcacheId: "spec08-estudiante",
    back() {}, forward() {}, refresh() {}, prefetch() {}, push() {},
    replace(destino) { destinos.push(destino); },
  }}>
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
  </div>
  </AppRouterContext.Provider>,
);

Object.assign(window, {
  montarAdmin() {
    const inicial = {
      descripcion: "Descripción inicial",
      lugar: "Aula",
      vence: "2026-12-30T10:00",
      pasos: [{ id: base.pasos[0].id, texto: "Abrir la sala" }],
      responsables: [],
    };
    const admin = {
      actual: inicial,
      aperturas: 0,
      renovaciones: [] as string[],
      liberaciones: [] as string[],
      envios: [] as FormData[],
      perdido: false,
      destino: "",
    };
    Object.assign(window, { admin });
    raiz.render(
      <AppRouterContext.Provider value={{
        bfcacheId: "spec08-admin",
        back() {}, forward() {}, refresh() {}, replace() {}, prefetch() {},
        push(destino) { admin.destino = destino; },
      }}>
        <FormularioTarea
          inicial={inicial}
          estudiantes={[]}
          accion={async (_, fd) => { admin.envios.push(fd); return {}; }}
          edicion={{
            abrir: async () => ({ estado: "vigente", token: String(++admin.aperturas), actual: admin.actual }),
            renovar: async (token) => {
              admin.renovaciones.push(token);
              return admin.perdido ? { estado: "perdido" } : { estado: "vigente", token };
            },
            liberar: async (token) => {
              admin.liberaciones.push(token);
              return { estado: "vigente", token };
            },
          }}
          etiquetaEnvio="Guardar tarea"
          cancelarHref="/detalle"
        />
      </AppRouterContext.Provider>,
    );
  },
});
