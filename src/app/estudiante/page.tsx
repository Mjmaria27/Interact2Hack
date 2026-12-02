import Link from "next/link";
import { requerirRol } from "@/server/auth";
import { cerrarSesion } from "../login/actions";

// Marcador provisional: la vista móvil del estudiante es SPEC-07.
export default async function EstudiantePage() {
  const perfil = await requerirRol("estudiante");
  return (
    <main>
      <h1>Mis tareas</h1>
      <p>
        Sesión de {perfil.nombre}. La lista de tareas llegará en SPEC-07.
      </p>
      <p>
        <Link href="/cuenta">Mi cuenta</Link>
      </p>
      <form action={cerrarSesion}>
        <button type="submit">Cerrar sesión</button>
      </form>
    </main>
  );
}
