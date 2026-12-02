import { requerirSesion } from "@/server/auth";
import { cerrarSesion } from "../login/actions";

// Página provisional para verificar la sesión (no es el diseño definitivo).
export default async function CuentaPage() {
  const perfil = await requerirSesion();
  return (
    <main>
      <h1>Mi cuenta</h1>
      <p>Nombre: {perfil.nombre}</p>
      <p>Correo: {perfil.correo}</p>
      <p>Perfil: {perfil.rol}</p>
      <form action={cerrarSesion}>
        <button type="submit">Cerrar sesión</button>
      </form>
    </main>
  );
}
