import { notFound } from "next/navigation";
import { EncabezadoAdmin } from "@/components/EncabezadoAdmin";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";
import { ChecklistLectura } from "@/components/ui/Checklist";
import { EstadoBadge } from "@/components/ui/EstadoBadge";
import { Progreso } from "@/components/ui/Progreso";
import { formatearFechaHora, formatearHora, tiempoRelativo } from "@/domain/formato";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { obtenerTarea } from "@/server/tareas";

export const dynamic = "force-dynamic";

// Detalle de tarea para el administrador: solo lectura (R47, S-27, D-13). La edición es de SPEC-06.
export default async function DetalleTareaPage({ params }: { params: Promise<{ id: string }> }) {
  await requerirRol("super_admin", "administrador");
  const { id } = await params;
  const ahora = new Date();
  const r = await obtenerTarea(await crearClienteServidor(), id, ahora);
  if (!r.ok && r.noEncontrada) notFound();

  return (
    <>
      <EncabezadoAdmin />
      <main id="contenido" className="i2h-pagina">
        <BotonEnlace href="/admin">Volver al tablero</BotonEnlace>
        <h1>Detalle de tarea</h1>

        {!r.ok && (
          <Alerta tipo="error" titulo={r.mensaje} accion={<BotonEnlace href={`/admin/tareas/${id}`}>Reintentar</BotonEnlace>}>
            Vuelve a intentarlo.
          </Alerta>
        )}

        {r.ok && (
          <>
            <section className="i2h-panel" aria-label="Datos de la tarea">
              <EstadoBadge estado={r.tarea.estado} />
              <p>{r.tarea.descripcion}</p>
              <p className="i2h-meta">
                <strong>Lugar:</strong> {r.tarea.lugar}
              </p>
              <p className="i2h-meta">
                <strong>Vencimiento:</strong> {formatearFechaHora(r.tarea.venceEn)} · {tiempoRelativo(r.tarea.venceEn, ahora)}
              </p>
              <p className="i2h-meta">
                <strong>Responsables:</strong>{" "}
                {r.tarea.responsables.length > 0 ? r.tarea.responsables.join(", ") : "Sin responsables"}
              </p>
              {r.tarea.terminadaEn && (
                <p className="i2h-meta">
                  <strong>Terminada:</strong> {formatearFechaHora(r.tarea.terminadaEn)}
                  {r.tarea.terminadaPorNombre ? ` · confirmada por ${r.tarea.terminadaPorNombre}` : ""}
                </p>
              )}
              {r.tarea.observaciones && (
                <p className="i2h-meta">
                  <strong>Observaciones:</strong> {r.tarea.observaciones}
                </p>
              )}
            </section>

            {r.tarea.estado === "vencida" && (
              <Alerta tipo="vencida">Esta tarea venció a las {formatearHora(r.tarea.venceEn)}</Alerta>
            )}

            <Progreso variante="detalle" marcados={r.tarea.pasosMarcados} total={r.tarea.pasosTotales} />

            <section aria-labelledby="pasos">
              <h2 id="pasos">Pasos</h2>
              <ChecklistLectura
                pasos={r.tarea.pasos.map((p) => ({
                  id: p.id,
                  texto: p.texto,
                  marcado: p.marcado_por_nombre !== null,
                  marcadoPor: p.marcado_por_nombre,
                }))}
              />
            </section>
          </>
        )}
      </main>
    </>
  );
}
