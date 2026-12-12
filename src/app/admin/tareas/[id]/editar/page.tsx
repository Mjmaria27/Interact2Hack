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
import { actualizarTareaAccion } from "../../actions";

export const dynamic = "force-dynamic";

// Editar y reasignar. Al abrir se adquiere el bloqueo de edición (R18, S-17); una tarea terminada no se edita (R29).
export default async function EditarTareaPage({ params }: { params: Promise<{ id: string }> }) {
  await requerirRol("super_admin", "administrador");
  const { id } = await params;
  const supabase = await crearClienteServidor();
  // Adquirir primero el bloqueo evita usar una lectura anterior a la edición de otro administrador.
  const { data: tengo, error: errorBloqueo } = await supabase.rpc("adquirir_bloqueo_tarea", { p_tarea: id });
  const r = await obtenerTarea(supabase, id);
  if (!r.ok && r.noEncontrada) notFound();

  let aviso: { titulo: string; texto: string } | null = null;
  let tarea = r.ok ? r.tarea : null;
  if (!r.ok) aviso = { titulo: r.mensaje, texto: "Vuelve a intentarlo." };
  else if (r.tarea.estado === "terminada") {
    aviso = { titulo: "Esta tarea ya está terminada.", texto: "Una tarea terminada queda archivada y no se puede editar." };
    tarea = null;
  } else if (tengo !== true) {
    aviso = errorBloqueo
      ? { titulo: "No se pudo obtener el bloqueo de edición.", texto: "Vuelve a intentarlo." }
      : { titulo: "Otro administrador está editando esta tarea.", texto: "Vuelve a intentarlo en unos minutos." };
    tarea = null;
  }
  const estudiantes = tarea ? await listarEstudiantes(supabase) : [];

  return (
    <>
      <EncabezadoAdmin />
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
            <BotonEnlace href={`/admin/tareas/${id}`}>Volver al detalle</BotonEnlace>
          </>
        )}
        {tarea && (
          <FormularioTarea
            estudiantes={estudiantes}
            accion={actualizarTareaAccion.bind(null, id)}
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
              responsables: tarea.responsableIds,
            }}
            etiquetaEnvio="Guardar tarea"
            cancelarHref={`/admin/tareas/${id}`}
          />
        )}
      </main>
    </>
  );
}
