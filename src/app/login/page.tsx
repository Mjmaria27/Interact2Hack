import { redirect } from "next/navigation";
import { obtenerPerfilActual } from "@/server/auth";
import { rutaInicial } from "@/domain/permisos";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { Campo, CampoContrasena } from "@/components/ui/Campo";
import { Encabezado } from "@/components/ui/Encabezado";
import { iniciarSesion } from "./actions";

const MENSAJES: Record<string, string> = {
  formato: "Revisa el formato del correo y completa la contraseña.",
  servicio: "No se pudo completar el inicio de sesión. Inténtalo de nuevo más tarde.",
  credenciales: "Correo o contraseña incorrectos.",
  cuenta: "Su cuenta no está habilitada. Consulte con un administrador.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const perfil = await obtenerPerfilActual();
  if (perfil) redirect(rutaInicial(perfil.rol));

  const { error } = await searchParams;
  const mensaje = error ? MENSAJES[error] : undefined;

  return (
    <>
      <Encabezado />
      <main id="contenido" className="i2h-pagina i2h-angosta">
        <div>
          <p className="i2h-kicker">Interact2Hack Staff</p>
          <h1>Iniciar sesión</h1>
        </div>
        {mensaje && <Alerta tipo="error">{mensaje}</Alerta>}
        <form action={iniciarSesion} className="i2h-formulario">
          <Campo
            etiqueta="Correo"
            obligatorio
            name="correo"
            type="email"
            autoComplete="username"
            inputMode="email"
          />
          <CampoContrasena
            etiqueta="Contraseña"
            obligatorio
            name="contrasena"
            autoComplete="current-password"
          />
          <BotonEnvio bloque textoCargando="Iniciando sesión…">
            Iniciar sesión
          </BotonEnvio>
        </form>
      </main>
    </>
  );
}
