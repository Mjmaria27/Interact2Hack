import { ActualizarVista } from "@/components/ActualizarVista";
import { notFound } from "next/navigation";
import { EncabezadoAdmin } from "@/components/EncabezadoAdmin";
import { AvisoTemporal } from "@/components/admin/AvisoTemporal";
import { BotonEliminar } from "@/components/admin/BotonEliminar";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";
import { ChecklistLectura } from "@/components/ui/Checklist";
import { EstadoBadge } from "@/components/ui/EstadoBadge";
import { Progreso } from "@/components/ui/Progreso";
import { formatearFechaHora, formatearHora, tiempoRelativo } from "@/domain/formato";
import { puedeEliminarTarea } from "@/domain/permisos";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { obtenerTarea } from "@/server/tareas";
import { eliminarTareaAccion } from "../actions";

export const dynamic = "force-dynamic";

// Detalle de tarea para el administrador: solo lectura (R47, S-27, D-13). La edición es de SPEC-06.
export default async function DetalleTareaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; desde?: string }>;
}) {
  await requerirRol("super_admin", "administrador");
  const { id } = await params;
  const { error, desde } = await searchParams;
  const lista = desde === "tareas";
  const ahora = new Date();
  const r = await obtenerTarea(await crearClienteServidor(), id, ahora);
  if (!r.ok && r.noEncontrada) notFound();

  return (
    <>
      <EncabezadoAdmin desdeTareas={lista} />
      <main id="contenido" className="i2h-pagina i2h-pagina--ancha">
        <ActualizarVista />
        {r.ok && !error && <AvisoTemporal destino={"/admin/tareas/" + id + (lista ? "?desde=tareas" : "")} />}
        <div className="i2h-titulo-pagina">
          <div>
            <h1>Detalle de tarea</h1>
          </div>
        </div>
        {error && (
          <Alerta tipo="error" titulo="No se pudo eliminar.">
            {error}
          </Alerta>
        )}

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
              <p><strong>Primer inicio:</strong> {r.tarea.iniciadaEn ? formatearFechaHora(r.tarea.iniciadaEn)
                : r.tarea.tieneActividad ? "Sin fecha verificable" : "Sin iniciar"}</p>
              {r.tarea.indicacionesAdmin && (
                <p><strong>Indicaciones del administrador:</strong> {r.tarea.indicacionesAdmin}</p>
              )}
              {r.tarea.observaciones && (
                <p className="i2h-meta">
                  <strong>Observaciones de ejecución:</strong> {r.tarea.observaciones}
                </p>
              )}
            </section>

            {r.tarea.estado === "vencida" && (
              <Alerta tipo="vencida">Esta tarea venció a las {formatearHora(r.tarea.venceEn)}</Alerta>
            )}

            <Progreso variante="detalle" marcados={r.tarea.pasosMarcados} total={r.tarea.pasosTotales} />

            <section aria-labelledby="pasos">
              <h2 id="pasos" className="i2h-region__titulo">
                Pasos
              </h2>
              <ChecklistLectura
                pasos={r.tarea.pasos.map((p) => ({
                  id: p.id,
                  texto: p.texto,
                  marcado: p.marcado_por_nombre !== null,
                  marcadoPor: p.marcado_por_nombre,
                }))}
              />
            </section>

            <section className="i2h-panel" aria-labelledby="eliminar">
              <h2 id="eliminar" className="i2h-region__titulo">Eliminar</h2>
              {puedeEliminarTarea({
                terminada: r.tarea.estado === "terminada",
                responsables: r.tarea.responsableIds.length,
                tieneActividad: r.tarea.tieneActividad,
              }) ? (
                <BotonEliminar accion={eliminarTareaAccion.bind(null, id)} nombre={r.tarea.descripcion} />
              ) : (
                <p className="i2h-meta">
                  {r.tarea.estado === "terminada"
                    ? "Una tarea terminada queda archivada y no se puede eliminar."
                    : r.tarea.responsableIds.length > 0
                      ? "No se puede eliminar mientras tenga responsables. Retira primero a sus responsables desde «Editar»."
                      : "No se puede eliminar: ya tiene actividad registrada."}
                </p>
              )}
            </section>
          </>
        )}
        <nav className="acciones-detalle" aria-label="Acciones de tarea">
          <BotonEnlace href={lista ? "/admin?vista=todas" : "/admin"}>
            {lista ? "Volver a tareas" : "Volver al tablero"}
          </BotonEnlace>
          {r.ok && r.tarea.estado !== "terminada" && (
            <BotonEnlace variante="primario" href={`/admin/tareas/${id}/editar${lista ? "?desde=tareas" : ""}`}>
              Editar
            </BotonEnlace>
          )}
        </nav>
      </main>
    </>
  );
}
