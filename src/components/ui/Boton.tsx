"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type VarianteBoton = "primario" | "secundario" | "destructivo" | "enlace";

type Comun = {
  variante?: VarianteBoton;
  /** La acción principal ocupa todo el ancho en celular. */
  bloque?: boolean;
  children: ReactNode;
};

type PropsBoton = Comun &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
    /**
     * Deshabilitado con motivo (DESIGN.md §5.5): el texto del motivo es visible y el botón sigue siendo
     * enfocable (aria-disabled). La activación se bloquea aquí, pero la operación real debe volver a validarse.
     */
    bloqueadoPorMotivo?: string;
  };

/** Botón (§5.5). Máximo un primario por vista y ninguno en el tablero del administrador (D-10). */
export function Boton({
  variante = "secundario",
  bloque,
  bloqueadoPorMotivo,
  children,
  onClick,
  type = "button",
  ...resto
}: PropsBoton) {
  const clases = `i2h-btn i2h-btn--${variante}${bloque ? " i2h-btn--bloque" : ""}`;
  const bloqueado = Boolean(bloqueadoPorMotivo);
  return (
    <>
      <button
        {...resto}
        type={type}
        className={clases}
        aria-disabled={bloqueado ? true : undefined}
        aria-describedby={bloqueado ? `${resto.id ?? "boton"}-motivo` : undefined}
        onClick={bloqueado ? (e) => e.preventDefault() : onClick}
      >
        {children}
      </button>
      {bloqueado && (
        <p className="i2h-btn__motivo" id={`${resto.id ?? "boton"}-motivo`}>
          {bloqueadoPorMotivo}
        </p>
      )}
    </>
  );
}

/** Enlace con aspecto de botón (misma variante y medidas). */
export function BotonEnlace({
  href,
  variante = "secundario",
  bloque,
  children,
}: Comun & { href: string }) {
  const clases = `i2h-btn i2h-btn--${variante}${bloque ? " i2h-btn--bloque" : ""}`;
  return (
    <Link href={href} className={clases}>
      {children}
    </Link>
  );
}
