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
  searchParams: Promise<{ desde?: string }>;
}) {
  await requerirRol("super_admin", "administrador");
  const { id } = await params;
  const { desde } = await searchParams;
  const lista = desde === "tareas";
  const ahora = new Date();
  const r = await obtenerTarea(await crearClienteServidor(), id, ahora);
  if (!r.ok && r.noEncontrada) notFound();

  return (
    <>
      <EncabezadoAdmin desdeTareas={lista} />
      <main id="contenido" className="i2h-pagina i2h-pagina--ancha">
        <ActualizarVista />
        {r.ok && <AvisoTemporal destino={"/admin/tareas/" + id + (lista ? "?desde=tareas" : "")} />}
        <div className="i2h-titulo-pagina">
          <div>
            <h1>Detalle de tarea</h1>
          </div>
        </div>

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
                pasosMarcados: r.tarea.pasosMarcados,
                iniciadaEn: r.tarea.iniciadaEn,
                observaciones: r.tarea.observaciones,
              }) ? (
                <BotonEliminar accion={eliminarTareaAccion.bind(null, id)} nombre={r.tarea.descripcion} />
              ) : (
                r.tarea.terminadaEn ? <p>La tarea está terminada. Se conserva su historial.</p>
                : r.tarea.iniciadaEn ? <p>La tarea ya se inició. Se protege el historial, aunque se retiren los responsables.</p>
                : r.tarea.tieneActividad || r.tarea.pasosMarcados > 0 ? <p>Hay actividad registrada en el checklist. No se puede eliminar.</p>
                : r.tarea.observaciones !== null ? <p>Se conservan las observaciones de ejecución. No se puede eliminar.</p>
                : <div className="guia-retiro">
                    <p>Primero retira a todos los responsables y guarda los cambios. Perderán el acceso y los avisos de esta tarea.</p>
                    <p>Después, vuelve aquí y confirma la eliminación si la tarea sigue sin iniciar.</p>
                    <BotonEnlace href={"/admin/tareas/" + id + "/editar" + (lista ? "?desde=tareas" : "") + "#sec-resp"}>
                      Revisar responsables
                    </BotonEnlace>
                  </div>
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
