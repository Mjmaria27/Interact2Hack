"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";

export function AvisoExito({
  children,
  celebrar = false,
  alTerminar,
}: {
  children: ReactNode;
  celebrar?: boolean;
  alTerminar?: () => void;
}) {
  const [visible, mostrar] = useState(true);
  const terminar = useEffectEvent(() => {
    mostrar(false);
    alTerminar?.();
  });
  useEffect(() => {
    const temporizador = window.setTimeout(terminar, 3000);
    return () => window.clearTimeout(temporizador);
  }, []);

  if (!visible) return null;
  return (
    <div className={celebrar ? "i2h-exito celebracion" : "i2h-exito"} role="status" aria-atomic="true">
      <span className="i2h-check" aria-hidden="true">
        ✓
      </span>
      <span>{children}</span>
      {celebrar && (
        <span className="i2h-confeti" aria-hidden="true">
          🎉
        </span>
      )}
    </div>
  );
}
