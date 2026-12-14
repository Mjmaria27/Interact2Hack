import Link from "next/link";
import { Marca } from "@/components/ui/Marca";
import { cerrarSesion } from "@/app/login/actions";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
const secciones = [
  ["tablero", "/admin", "▦", "Tablero"],
  ["todas", "/admin?vista=todas", "☷", "Todas las tareas"],
  ["estudiantes", "/admin?vista=estudiantes", "♙", "Estudiantes"],
];
export function BarraAdmin({ activo, nombre }: { activo: string; nombre?: string }) {
  return (
    <aside>
      <Marca />
      <nav aria-label="Administración">
        {secciones.map(([id, href, icon, label]) => (
          <Link key={id} href={href} aria-current={activo === id ? "page" : undefined}>
            <span aria-hidden>{icon}</span> {label}
          </Link>
        ))}
      </nav>
      <div className="profile">
        <Link href="/cuenta">{nombre || "Mi cuenta"}</Link>
        <small>Administrador</small>
      </div>
      <form action={cerrarSesion}>
        <BotonEnvio variante="secundario" textoCargando="Cerrando…">
          Cerrar sesión
        </BotonEnvio>
      </form>
    </aside>
  );
}
