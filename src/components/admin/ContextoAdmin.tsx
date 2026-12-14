"use client";

import { createContext, useContext, useRef, type ReactNode, type RefObject } from "react";
import Link from "next/link";

type Pendiente = { destino: string };
const PendienteContext = createContext<RefObject<Pendiente | null> | null>(null);
const NombreContext = createContext("");

export function ContextoAdmin({ nombre, children }: { nombre: string; children: ReactNode }) {
  const pendiente = useRef<Pendiente | null>(null);
  return (
    <NombreContext.Provider value={nombre}>
      <PendienteContext.Provider value={pendiente}>{children}</PendienteContext.Provider>
    </NombreContext.Provider>
  );
}

export function PerfilAdmin() {
  const nombre = useContext(NombreContext).trim();
  const iniciales = nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => Array.from(p)[0])
    .join("")
    .toUpperCase();
  return (
    <Link href="/cuenta" aria-label={nombre ? "Abrir mi cuenta, " + nombre : "Abrir mi cuenta"}>
      <span aria-hidden="true" className="avatar-admin">
        {iniciales || "A"}
      </span>
      <span className="nombre-admin">{nombre || "Mi cuenta"}</span>
    </Link>
  );
}

export function useAvisoPendiente() {
  return useContext(PendienteContext);
}
