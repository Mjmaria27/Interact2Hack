import { ActualizarVista } from "@/components/ActualizarVista";
import Link from "next/link";
import { AvisoTemporal } from "@/components/admin/AvisoTemporal";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { GestionTareas } from "@/components/admin/GestionTareas";
import { ResumenInteractivo } from "@/components/admin/ResumenInteractivo";
import { Alerta, AvisoExito } from "@/components/ui/Alerta";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { obtenerTablero } from "@/server/tareas";
import { listarEstudiantes } from "@/server/tareas-escritura";
import { formatearFechaHora } from "@/domain/formato";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; vista?: string; estado?: string }>;
}) {
  await requerirRol("super_admin", "administrador");
  const { aviso, vista, estado } = await searchParams;
  const personas = vista === "estudiantes";
  const db = await crearClienteServidor();
  const resultado = await obtenerTablero(db);
  const estudiantes = personas ? await listarEstudiantes(db) : [];
  const tareas = resultado.ok
    ? resultado.grupos.flatMap((g) =>
        g.tareas.map(
          ({
            id,
            estado,
            descripcion,
            lugar,
            responsables,
            venceEn,
            iniciadaEn,
            tieneActividad,
            pasosMarcados,
            pasosTotales,
          }) => ({
            id,
            estado,
            descripcion,
            lugar,
            responsables,
            fecha: formatearFechaHora(venceEn),
            inicio: iniciadaEn
              ? formatearFechaHora(iniciadaEn)
              : tieneActividad
                ? "Sin fecha verificable"
                : null,
            pasosMarcados,
            pasosTotales,
          }),
        ),
      )
    : [];
  return (
    <>
      <BarraAdmin activo={vista ?? "tablero"} />
      <main id="contenido">
        <ActualizarVista />
        {resultado.ok && !vista && <AvisoTemporal destino="/admin" />}
        {aviso === "eliminada" && <AvisoExito>Tarea eliminada</AvisoExito>}
        <div className="top">
          <div>
            <div className="eyebrow">ADMINISTRACIÓN / STAFF</div>
            <h1>
              {personas
                ? "Estudiantes activos"
                : vista === "todas"
                  ? "Todas las tareas"
                  : "Tablero de tareas"}
            </h1>
            <p>
              {personas
                ? "Consulta la carga de trabajo por estudiante."
                : vista === "todas"
                  ? "Busca por tarea, lugar o responsable y gestiona las asignaciones."
                  : "Coordina al equipo y supervisa el avance del evento."}
            </p>
          </div>
          <div className="accesos">
            {!personas && vista !== "todas" && (
              <Link className="ver" href="/admin?vista=todas">
                Consultar tareas
              </Link>
            )}
            <Link className="primary" href="/admin/tareas/nueva">
              + Crear tarea
            </Link>
          </div>
        </div>
        {!resultado.ok ? (
          <Alerta tipo="error" titulo={resultado.mensaje} accion={<Link href="/admin">Reintentar</Link>}>
            Tus datos no cambiaron. Vuelve a intentarlo.
          </Alerta>
        ) : personas ? (
          <section className="personas">
            {estudiantes.map((e) => (
              <article key={e.id}>
                <strong>{e.nombre}</strong>
                <span>
                  {
                    resultado.tareas.filter(
                      (t) => t.estado !== "terminada" && t.responsableIds.includes(e.id),
                    ).length
                  }{" "}
                  tareas activas
                </span>
              </article>
            ))}
            {!estudiantes.length && <p>No se encontraron estudiantes activos.</p>}
          </section>
        ) : vista === "todas" ? (
          <GestionTareas key={estado ?? "todas"} tareas={tareas} inicial={estado} />
        ) : (
          <ResumenInteractivo tareas={tareas} />
        )}
      </main>
    </>
  );
}
