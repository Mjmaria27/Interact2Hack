"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoCheck, IconoPersona } from "@/components/ui/iconos";

export function NavegacionEstudiante({ variante }: { variante: "superior" | "inferior" }) {
  const ruta = usePathname();
  const enListado = ruta === "/estudiante";

  return (
    <nav className={`estudiante-nav estudiante-nav--${variante}`} aria-label="Navegación del estudiante">
      <Link href="/estudiante" aria-current={enListado ? "page" : "location"}>
        {variante === "inferior" && <IconoCheck />}
        Mis tareas
      </Link>
      <Link href="/cuenta">
        {variante === "inferior" && <IconoPersona />}
        Cuenta
      </Link>
    </nav>
  );
}
