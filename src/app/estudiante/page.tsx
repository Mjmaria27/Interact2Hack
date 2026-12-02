import { requerirRol } from "@/server/auth";
import { BotonEnlace } from "@/components/ui/Boton";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { Encabezado } from "@/components/ui/Encabezado";
import { cerrarSesion } from "../login/actions";

// Marcador provisional: la vista móvil del estudiante es SPEC-07.
export default async function EstudiantePage() {
  const perfil = await requerirRol("estudiante");
  return (
    <>
      <Encabezado>
        <BotonEnlace href="/cuenta">Mi cuenta</BotonEnlace>
        <form action={cerrarSesion}>
          <BotonEnvio variante="secundario" textoCargando="Cerrando sesión…">
            Cerrar sesión
          </BotonEnvio>
        </form>
      </Encabezado>
      <main id="contenido" className="i2h-pagina">
        <h1>Mis tareas</h1>
        <p>Sesión de {perfil.nombre}. La lista de tareas llegará en SPEC-07.</p>
      </main>
    </>
  );
}
