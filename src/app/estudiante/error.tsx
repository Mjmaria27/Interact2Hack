"use client";

import { Alerta } from "@/components/ui/Alerta";
import { Boton } from "@/components/ui/Boton";

export default function ErrorEstudiante({ retry }: { retry: () => void }) {
  return (
    <main id="contenido" className="i2h-pagina">
      <h1>Error al cargar</h1>
      <Alerta tipo="error" accion={<Boton onClick={retry}>Reintentar</Boton>}>
        No pudimos cargar la información de tus tareas.
      </Alerta>
    </main>
  );
}
