import Link from "next/link";
import { requerirRol } from "@/server/auth";
import { cerrarSesion } from "../login/actions";

// Marcador provisional: el tablero del administrador es SPEC-05.
export default async function AdminPage() {
  const perfil = await requerirRol("super_admin", "administrador");
  return (
    <main>
      <h1>Área de administración</h1>
      <p>
        Sesión de {perfil.nombre} ({perfil.rol}). El tablero llegará en SPEC-05.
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
