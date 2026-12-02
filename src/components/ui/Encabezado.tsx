import Image from "next/image";
import type { ReactNode } from "react";

/**
 * Barra superior con el logotipo oficial (ancho mínimo 96 px sobre negro, DESIGN.md §3.2).
 * Los archivos independientes del logotipo siguen pendientes de A-12: `public/brand/interact2hack-logo.png`
 * es la imagen literal extraída del brand board oficial, sin modificaciones ni reconstrucción.
 */
export function Encabezado({ children }: { children?: ReactNode }) {
  return (
    <header className="i2h-encabezado">
      <Image
        className="i2h-encabezado__logo"
        src="/brand/interact2hack-logo.png"
        alt="Interact2Hack"
        width={560}
        height={264}
        priority
        unoptimized
      />
      {children && <div className="i2h-acciones">{children}</div>}
    </header>
  );
}
