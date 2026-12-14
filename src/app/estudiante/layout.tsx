import Link from "next/link";
import { Marca } from "@/components/ui/Marca";
import { requerirRol } from "@/server/auth";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { cerrarSesion } from "../login/actions";
import "./estudiante.css";
export default async function EstudianteLayout({ children }: { children: React.ReactNode }) {
  const { nombre } = await requerirRol("estudiante");
  const iniciales = nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <div className="estudiante">
      <header>
        <div>
          <Marca />
          <div className="profile">
            <Link href="/cuenta" aria-label={"Mi cuenta: " + nombre}>
              <span className="avatar">{iniciales}</span>
              <span className="muted">{nombre} · Estudiante</span>
            </Link>
            <form action={cerrarSesion}>
              <BotonEnvio variante="secundario" textoCargando="Saliendo…">
                Salir
              </BotonEnvio>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
