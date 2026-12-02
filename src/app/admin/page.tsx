import { requerirRol } from "@/server/auth";
import { BotonEnlace } from "@/components/ui/Boton";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { Encabezado } from "@/components/ui/Encabezado";
import { cerrarSesion } from "../login/actions";

// Marcador provisional: el tablero del administrador es SPEC-05 (sin botones primarios, D-10).
export default async function AdminPage() {
  const perfil = await requerirRol("super_admin", "administrador");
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
        <h1>Área de administración</h1>
        <p>
          Sesión de {perfil.nombre} ({perfil.rol}). El tablero llegará en SPEC-05.
        </p>
      </main>
    </>
  );
}
