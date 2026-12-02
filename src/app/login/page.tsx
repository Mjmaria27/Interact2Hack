import { redirect } from "next/navigation";
import { obtenerPerfilActual } from "@/server/auth";
import { rutaInicial } from "@/domain/permisos";
import { iniciarSesion } from "./actions";

const MENSAJES: Record<string, string> = {
  credenciales: "Correo o contraseña incorrectos.",
  cuenta: "Su cuenta no está habilitada. Consulte con un administrador.",
};

// Interfaz provisional para probar la autenticación (el diseño definitivo llega en SPEC-03).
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
    <main>
      <h1>Interact2Hack Staff</h1>
      <h2>Iniciar sesión</h2>
      {mensaje && <p role="alert">{mensaje}</p>}
      <form action={iniciarSesion}>
        <p>
          <label htmlFor="correo">Correo</label>
          <br />
          <input id="correo" name="correo" type="email" autoComplete="username" required />
        </p>
        <p>
          <label htmlFor="contrasena">Contraseña</label>
          <br />
          <input id="contrasena" name="contrasena" type="password" autoComplete="current-password" required />
        </p>
        <button type="submit">Entrar</button>
      </form>
    </main>
  );
}
