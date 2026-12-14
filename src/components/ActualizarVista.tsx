"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

export function ActualizarVista() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  useEffect(() => {
    if (pendiente) return;
    function actualizar() {
      if (document.visibilityState === "visible" && navigator.onLine) iniciar(() => router.refresh());
    }
    const intervalo = window.setInterval(actualizar, 20000);
    document.addEventListener("visibilitychange", actualizar);
    window.addEventListener("online", actualizar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", actualizar);
      window.removeEventListener("online", actualizar);
    };
  }, [router, pendiente]);
  return null;
}
