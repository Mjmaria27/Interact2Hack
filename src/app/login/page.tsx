import { redirect } from "next/navigation";
import { obtenerPerfilActual } from "@/server/auth";
import { rutaInicial } from "@/domain/permisos";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { Marca } from "@/components/ui/Marca";
import { Clave } from "./clave";
import "./login.css";
import { iniciarSesion } from "./actions";

const MENSAJES: Record<string, string> = {
  formato: "Revisa el formato del correo y completa la contraseña.",
  servicio: "No se pudo completar el inicio de sesión. Inténtalo de nuevo más tarde.",
  credenciales: "Correo o contraseña incorrectos.",
  cuenta: "Su cuenta no está habilitada. Consulte con un administrador.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const perfil = await obtenerPerfilActual();
  if (perfil) redirect(rutaInicial(perfil.rol));

  const { error } = await searchParams;
  const mensaje = error ? MENSAJES[error] : undefined;

  return (
    <div className="acceso">
      <main id="contenido">
        <section className="brand">
          <Marca />
          <div>
            <div className="dash" />
            <h1>
              TODO EL EQUIPO.
              <br />
              <span className="accent">
                UN MISMO
                <br />
                OBJETIVO.
              </span>
            </h1>
            <p>Organiza, coordina y da seguimiento a las tareas del equipo organizador del hackathon.</p>
          </div>
          <div className="foot">INTERACT2HACK / COORDINACIÓN DEL STAFF</div>
        </section>
        <section className="access">
          <div className="panel">
            <div className="eyebrow">ACCESO AL STAFF</div>
            <h2>INICIAR SESIÓN</h2>
            <p className="intro">Ingresa tus credenciales para acceder a tu espacio de trabajo.</p>
            <form action={iniciarSesion}>
              <label htmlFor="correo">Correo electrónico</label>
              <input
                id="correo"
                type="email"
                name="correo"
                autoComplete="username"
                placeholder="usuario@usfq.edu.ec"
                required
              />
              <Clave />
              {mensaje && <Alerta tipo="error">{mensaje}</Alerta>}
              <BotonEnvio bloque textoCargando="Iniciando sesión…">
                Iniciar sesión →
              </BotonEnvio>
            </form>
            <p className="hint">¿Problemas de acceso? Contacta al administrador del evento.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
