import Image from "next/image";
import Link from "next/link";
import { cerrarSesion } from "@/app/login/actions";
import { BotonEnvio } from "@/components/ui/BotonEnvio";

/**
 * Barra superior del administrador (DESIGN.md §5.8): logotipo oficial, enlaces con punto lima en el activo y
 * cuenta a la derecha. Solo enlaza pantallas que existen; «Tareas» y «Usuarios» se añadirán con sus specs.
 * La barra inferior de pestañas para celular queda pendiente.
 */
export function BarraAdmin({ activo }: { activo: "tablero" | "cuenta" }) {
  return (
    <header className="i2h-barra">
      <Link href="/admin" aria-label="Interact2Hack, ir al tablero">
        <Image
          className="i2h-barra__logo"
          src="/brand/interact2hack-logo.png"
          alt="Interact2Hack"
          width={560}
          height={264}
          priority
          unoptimized
        />
      </Link>
      <nav className="i2h-barra__nav" aria-label="Principal">
        <Link href="/admin" className="i2h-barra__enlace" aria-current={activo === "tablero" ? "page" : undefined}>
          Tablero
        </Link>
        <Link href="/cuenta" className="i2h-barra__enlace" aria-current={activo === "cuenta" ? "page" : undefined}>
          Mi cuenta
        </Link>
      </nav>
      <form action={cerrarSesion} className="i2h-barra__salir">
        <BotonEnvio variante="secundario" textoCargando="Cerrando sesión…">
          Cerrar sesión
        </BotonEnvio>
      </form>
    </header>
  );
}
