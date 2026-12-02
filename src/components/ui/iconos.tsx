// Iconos decorativos (aria-hidden): trazo de 2 px y terminaciones rectas, coherentes con radio 0.
// Cuando un icono va solo, el control que lo contiene debe tener nombre accesible (DESIGN.md §6.7).
import type { ReactNode } from "react";

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg className="i2h-icono" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export const IconoAlerta = () => (
  <Icono>
    <path d="M12 3L2.5 20h19L12 3z" />
    <path d="M12 10v5M12 17.5v.5" />
  </Icono>
);
export const IconoReloj = () => (
  <Icono>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </Icono>
);
export const IconoProgreso = () => (
  <Icono>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3a9 9 0 0 1 0 18z" />
  </Icono>
);
export const IconoUsuarioVacio = () => (
  <Icono>
    <circle cx="12" cy="8" r="4" strokeDasharray="3 2" />
    <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" strokeDasharray="3 2" />
  </Icono>
);
export const IconoCheck = () => (
  <Icono>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icono>
);
export const IconoGuion = () => (
  <Icono>
    <path d="M6 12h12" />
  </Icono>
);
export const IconoLugar = () => (
  <Icono>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Icono>
);
export const IconoPersona = () => (
  <Icono>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
  </Icono>
);
export const IconoInfo = () => (
  <Icono>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.5v.5" />
  </Icono>
);
export const IconoOjo = () => (
  <Icono>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icono>
);
export const IconoOjoCerrado = () => (
  <Icono>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <path d="M4 20L20 4" />
  </Icono>
);
export const IconoChevron = () => (
  <Icono>
    <path d="M6 9l6 6 6-6" />
  </Icono>
);
