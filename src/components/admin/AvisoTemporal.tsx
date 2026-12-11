"use client";

import { useEffect, useState } from "react";
import { AvisoExito } from "@/components/ui/Alerta";

/** Aviso breve de éxito: visible 4 s y luego desaparece (DESIGN.md §5.6). Solo se renderiza tras una operación completada. */
export function AvisoTemporal({ mensaje }: { mensaje: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(t);
  }, []);
  return visible ? <AvisoExito>{mensaje}</AvisoExito> : null;
}
