"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import type { VarianteBoton } from "./Boton";

/** Botón de envío de formulario con estado «cargando»: texto distinto e inactivo para evitar envíos dobles (§4.8). */
export function BotonEnvio({
  variante = "primario",
  bloque,
  textoCargando,
  children,
}: {
  variante?: VarianteBoton;
  bloque?: boolean;
  textoCargando: string;
  children: ReactNode;
}) {
  const { pending } = useFormStatus();
  const clases = `i2h-btn i2h-btn--${variante}${bloque ? " i2h-btn--bloque" : ""}`;
  return (
    <button type="submit" className={clases} aria-disabled={pending || undefined} onClick={(e) => pending && e.preventDefault()}>
      {pending ? textoCargando : children}
    </button>
  );
}
