import { requerirSesion } from "@/server/auth";
import { rutaInicial } from "@/domain/permisos";
import { BotonEnlace } from "@/components/ui/Boton";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { Encabezado } from "@/components/ui/Encabezado";
import { cerrarSesion } from "../login/actions";

// Página provisional para verificar la sesión: usa el sistema de diseño, sin lógica nueva.
export default async function CuentaPage() {
  const perfil = await requerirSesion();
  return (
    <>
      <Encabezado>
        <BotonEnlace href={rutaInicial(perfil.rol)}>Volver</BotonEnlace>
        <form action={cerrarSesion}>
          <BotonEnvio variante="secundario" textoCargando="Cerrando sesión…">
            Cerrar sesión
          </BotonEnvio>
        </form>
      </Encabezado>
      <main id="contenido" className="i2h-pagina i2h-angosta">
        <h1>Mi cuenta</h1>
        <section className="i2h-panel" aria-label="Datos de la cuenta">
          <p>
            <span className="i2h-meta">Nombre</span>
            <br />
            {perfil.nombre}
          </p>
          <p>
            <span className="i2h-meta">Correo</span>
            <br />
            {perfil.correo}
          </p>
          <p>
            <span className="i2h-meta">Perfil</span>
            <br />
            {perfil.rol}
          </p>
        </section>
      </main>
    </>
  );
}
