"use client";

import { useEffect, useState } from "react";
import { AvisoExito } from "@/components/ui/Alerta";
import { useAvisoPendiente } from "./ContextoAdmin";

// El layout sobrevive a la navegación. Solo la vista de destino consume el
// resultado de la acción, sin dejar indicadores de éxito en la URL o el historial.
export function AvisoTemporal({ destino }: { destino: string }) {
  const pendiente = useAvisoPendiente();
  const [visible, mostrar] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (pendiente?.current?.destino !== destino) return;
      pendiente.current = null;
      mostrar(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [destino, pendiente]);
  if (!visible) return null;
  const creacion = destino === "/admin";
  return (
    <AvisoExito celebrar={creacion} alTerminar={() => mostrar(false)}>
      {creacion ? "¡Tarea creada correctamente!" : destino === "/admin?vista=todas" ? "Tarea eliminada correctamente" : "Cambios guardados correctamente"}
    </AvisoExito>
  );
}
