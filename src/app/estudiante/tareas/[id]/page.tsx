import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";
import { EstadoBadge } from "@/components/ui/EstadoBadge";
import { requerirRol } from "@/server/auth";
import { obtenerTareaEstudiante } from "@/server/tareas/estudiantes";
import { baseEjecucionEstudiante } from "@/server/tareas/lectura-ejecucion";
import { presentarTareaAsignada } from "../../presentacion-tarea";
import { consultarEjecucionEstudiante, escribirTareaEstudiante } from "../actions";
import { ChecklistBorrador } from "./checklist-borrador";

export const metadata: Metadata = { title: "Detalle de tarea | Interact2Hack Staff" };

export default async function DetalleTareaPage({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await requerirRol("estudiante");
  const { id } = await params;
  const tarea = await obtenerTareaEstudiante(perfil.id, id);
  if (!tarea) notFound();

  const ahora = new Date();
  const { estado, fechaHora, tiempoRelativo } = presentarTareaAsignada(tarea, ahora);
  const base = baseEjecucionEstudiante(tarea, perfil.id, ahora);

  return (
    <main id="contenido" className="i2h-pagina estudiante-detalle">
      <BotonEnlace href="/estudiante" variante="enlace">Volver a mis tareas</BotonEnlace>

      <div className="estudiante-bloque">
        <h1>{tarea.descripcion}</h1>
        <div><EstadoBadge estado={estado} /></div>
        <dl className="i2h-panel estudiante-bloque">
          <div>
            <dt className="i2h-meta">Lugar</dt>
            <dd>{tarea.lugar}</dd>
          </div>
          <div>
            <dt className="i2h-meta">Vencimiento</dt>
            <dd><time dateTime={tarea.vence_en}>{fechaHora}</time></dd>
            {estado !== "terminada" && <dd className="i2h-meta">{tiempoRelativo}</dd>}
          </div>
        </dl>
      </div>

      {estado === "vencida" && <Alerta tipo="vencida" titulo="Se alcanzó la hora límite" />}

      {tarea.indicaciones_admin && (
        <section className="i2h-panel estudiante-bloque" aria-labelledby="titulo-indicaciones">
          <h2 id="titulo-indicaciones">Indicaciones del administrador</h2>
          <p className="estudiante-observaciones">{tarea.indicaciones_admin}</p>
        </section>
      )}

      <section className="estudiante-bloque" aria-labelledby="titulo-checklist">
        <h2 id="titulo-checklist">Pasos de la tarea</h2>
        {tarea.pasos.length === 0 ? (
          <Alerta>Esta tarea no tiene pasos registrados.</Alerta>
        ) : (
          <ChecklistBorrador
            key={tarea.id}
            tareaId={tarea.id}
            titulo={tarea.descripcion}
            inicial={base}
            escribirAction={escribirTareaEstudiante}
            consultarAction={consultarEjecucionEstudiante}
          />
        )}
      </section>

      {tarea.pasos.length === 0 && tarea.observaciones && (
        <section className="i2h-panel estudiante-bloque" aria-labelledby="titulo-observaciones">
          <h2 id="titulo-observaciones">Observaciones de ejecución</h2>
          <p className="estudiante-observaciones">{tarea.observaciones}</p>
        </section>
      )}
    </main>
  );
}
