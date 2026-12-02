"use client";

import { Alerta } from "@/components/ui/Alerta";
import { Boton } from "@/components/ui/Boton";

// Error inesperado en el tablero o en el detalle (fallo de red, configuración, etc.).
export default function ErrorAdmin({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="contenido" className="i2h-pagina">
      <h1>Tablero</h1>
      <Alerta
        tipo="error"
        titulo="No se pudo mostrar esta pantalla."
        accion={<Boton variante="secundario" onClick={reset}>Reintentar</Boton>}
      >
        Ocurrió un error inesperado. Vuelve a intentarlo.
      </Alerta>
    </main>
  );
}
