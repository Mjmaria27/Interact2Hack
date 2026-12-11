import type { ReactNode } from "react";
import { Encabezado } from "@/components/ui/Encabezado";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { cerrarSesion } from "../login/actions";
import { NavegacionEstudiante } from "./navegacion";
import "./estudiante.css";

export default function EstudianteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="estudiante">
      <Encabezado>
        <NavegacionEstudiante variante="superior" />
        <form action={cerrarSesion}>
          <BotonEnvio variante="secundario" textoCargando="Cerrando sesión…">
            Cerrar sesión
          </BotonEnvio>
        </form>
      </Encabezado>
      {children}
      <NavegacionEstudiante variante="inferior" />
    </div>
  );
}
