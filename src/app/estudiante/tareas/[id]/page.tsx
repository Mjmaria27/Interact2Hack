import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";
import { ChecklistLectura } from "@/components/ui/Checklist";
import { EstadoBadge } from "@/components/ui/EstadoBadge";
import { Progreso } from "@/components/ui/Progreso";
import { requerirRol } from "@/server/auth";
import { obtenerTareaEstudiante } from "@/server/tareas/estudiantes";
import { presentarTareaAsignada } from "../../presentacion-tarea";

export const metadata: Metadata = { title: "Detalle de tarea | Interact2Hack Staff" };

export default async function DetalleTareaPage({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await requerirRol("estudiante");
  const { id } = await params;
  const tarea = await obtenerTareaEstudiante(perfil.id, id);
  if (!tarea) notFound();

  const { estado, fechaHora, tiempoRelativo, pasosMarcados } = presentarTareaAsignada(tarea, new Date());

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

      <section className="estudiante-bloque" aria-labelledby="titulo-checklist">
        <h2 id="titulo-checklist">Pasos de la tarea</h2>
        {tarea.pasos.length > 0 ? (
          <>
            <Progreso variante="detalle" marcados={pasosMarcados} total={tarea.pasos.length} />
            <ChecklistLectura pasos={tarea.pasos.map((paso) => ({
              id: paso.id,
              texto: paso.texto,
              marcado: paso.marcado_en !== null,
              marcadoPor: paso.marcado_por_nombre,
            }))} />
          </>
        ) : (
          <Alerta>Esta tarea no tiene pasos registrados.</Alerta>
        )}
      </section>

      {tarea.observaciones && (
        <section className="i2h-panel estudiante-bloque" aria-labelledby="titulo-observaciones">
          <h2 id="titulo-observaciones">Observaciones</h2>
          <p className="estudiante-observaciones">{tarea.observaciones}</p>
        </section>
      )}
    </main>
  );
}
