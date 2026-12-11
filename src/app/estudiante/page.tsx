import type { Metadata } from "next";
import { requerirRol } from "@/server/auth";
import { obtenerTareasEstudiante } from "@/server/tareas/estudiantes";
import { Alerta } from "@/components/ui/Alerta";
import { TarjetaTarea } from "@/components/ui/TarjetaTarea";
import { presentarTareaAsignada } from "./presentacion-tarea";

export const metadata: Metadata = { title: "Mis tareas | Interact2Hack Staff" };

export default async function EstudiantePage() {
  const perfil = await requerirRol("estudiante");
  const tareas = await obtenerTareasEstudiante(perfil.id);
  const ahora = new Date();

  return (
    <main id="contenido" className="i2h-pagina">
      <h1>Mis tareas</h1>
      {tareas.length === 0 ? (
        <Alerta titulo="Aún no tienes tareas asignadas">
          Tus tareas aparecerán aquí cuando el equipo organizador te las asigne.
        </Alerta>
      ) : (
        <ul className="i2h-grilla estudiante-lista" aria-label="Tareas asignadas">
          {tareas.map((tarea) => (
            <li key={tarea.id}>
              <TarjetaTarea
                {...presentarTareaAsignada(tarea, ahora)}
                href={`/estudiante/tareas/${tarea.id}`}
                titulo={tarea.descripcion}
                lugar={tarea.lugar}
                responsables="Tú"
                pasosTotales={tarea.pasos.length}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
