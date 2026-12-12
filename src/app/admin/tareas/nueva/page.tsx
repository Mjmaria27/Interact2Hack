import { EncabezadoAdmin } from "@/components/EncabezadoAdmin";
import { FormularioTarea } from "@/components/admin/FormularioTarea";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { listarEstudiantes } from "@/server/tareas-escritura";
import { crearTareaAccion } from "../actions";

export const dynamic = "force-dynamic";

// Crear tarea (M5, M6). La acción vuelve a validar y a comprobar el rol en el servidor.
export default async function NuevaTareaPage() {
  await requerirRol("super_admin", "administrador");
  const estudiantes = await listarEstudiantes(await crearClienteServidor());
  return (
    <>
      <EncabezadoAdmin />
      <main id="contenido" className="i2h-pagina i2h-pagina--ancha">
        <div className="i2h-titulo-pagina">
          <div>
            <h1>Crear tarea</h1>
          </div>
        </div>
        <FormularioTarea
          estudiantes={estudiantes}
          accion={crearTareaAccion}
          inicial={{ descripcion: "", lugar: "", vence: "", pasos: [], responsables: [] }}
          etiquetaEnvio="Crear tarea"
          permiteIndicaciones
          cancelarHref="/admin"
        />
      </main>
    </>
  );
}
