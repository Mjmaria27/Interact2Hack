import { notFound } from "next/navigation";
import { EncabezadoAdmin } from "@/components/EncabezadoAdmin";
import { FormularioTarea } from "@/components/admin/FormularioTarea";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";
import { isoADatetimeLocal } from "@/domain/formato";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { obtenerTarea } from "@/server/tareas";
import { listarEstudiantes } from "@/server/tareas-escritura";
import { abrirEdicionAccion, actualizarTareaAccion, cancelarEdicionAccion, renovarEdicionAccion } from "../../actions";

export const dynamic = "force-dynamic";

// El formulario adquiere un bloqueo por apertura una vez montado.
export default async function EditarTareaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ desde?: string }> }) {
  await requerirRol("super_admin", "administrador");
  const { id } = await params;
  const lista = (await searchParams).desde === "tareas";
  const detalle = `/admin/tareas/${id}${lista ? "?desde=tareas" : ""}`;
  const supabase = await crearClienteServidor();
  const r = await obtenerTarea(supabase, id);
  if (!r.ok && r.noEncontrada) notFound();

  let aviso: { titulo: string; texto: string } | null = null;
  let tarea = r.ok ? r.tarea : null;
  if (!r.ok) aviso = { titulo: r.mensaje, texto: "Vuelve a intentarlo." };
  else if (r.tarea.estado === "terminada") {
    aviso = { titulo: "Esta tarea ya está terminada.", texto: "Una tarea terminada queda archivada y no se puede editar." };
    tarea = null;
  }
  const estudiantes = tarea ? await listarEstudiantes(supabase) : [];

  return (
    <>
      <EncabezadoAdmin desdeTareas={lista} />
      <main id="contenido" className="i2h-pagina i2h-pagina--ancha">
        <div className="i2h-titulo-pagina">
          <div>
            <h1>Editar tarea</h1>
          </div>
        </div>
        {aviso && (
          <>
            <Alerta tipo="info" titulo={aviso.titulo}>
              {aviso.texto}
            </Alerta>
            <BotonEnlace href={detalle}>Volver al detalle</BotonEnlace>
          </>
        )}
        {tarea && (
          <FormularioTarea
            key={id}
            yaPasoInicial={tarea.estado === "vencida"}
            estudiantes={estudiantes}
            accion={actualizarTareaAccion.bind(null, id, lista)}
            edicion={{
              abrir: abrirEdicionAccion.bind(null, id),
              renovar: renovarEdicionAccion.bind(null, id),
              liberar: cancelarEdicionAccion.bind(null, id),
            }}
            inicial={{
              descripcion: tarea.descripcion,
              lugar: tarea.lugar,
              vence: isoADatetimeLocal(tarea.venceEn),
              pasos: tarea.pasos.map((p) => ({
                id: p.id,
                texto: p.texto,
                marcado: p.marcado_por_nombre !== null,
                marcadoPor: p.marcado_por_nombre,
              })),
              responsables: [...tarea.responsableIds].sort(),
            }}
            etiquetaEnvio="Guardar tarea"
            cancelarHref={detalle}
          />
        )}
      </main>
    </>
  );
}
