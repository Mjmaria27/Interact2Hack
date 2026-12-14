"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ResultadoEscritura } from "@/server/tareas-escritura";
import { Alerta } from "@/components/ui/Alerta";
import { Boton } from "@/components/ui/Boton";
import { useAvisoPendiente } from "./ContextoAdmin";

export function BotonEliminar({ accion, nombre }: { accion: () => Promise<ResultadoEscritura>; nombre: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const avisoRef = useAvisoPendiente();
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, mostrarError] = useState("");

  function confirmar() {
    iniciar(async () => {
      mostrarError("");
      try {
        const resultado = await accion();
        if (!resultado.ok) {
          mostrarError(resultado.mensaje);
          return;
        }
        const destino = "/admin?vista=todas";
        if (avisoRef) avisoRef.current = { destino };
        router.replace(destino);
      } catch {
        mostrarError("No se pudo confirmar la eliminación. Comprueba la lista de tareas antes de reintentar.");
      }
    });
  }

  return (
    <>
      <Boton variante="destructivo" onClick={() => {
        mostrarError("");
        dialogo.current?.showModal();
      }}>
        Eliminar tarea
      </Boton>
      <dialog ref={dialogo} className="i2h-dialogo confirmar-borrado" aria-labelledby="dlg-titulo"
        aria-describedby="dlg-texto" onCancel={evento => { if (pendiente) evento.preventDefault(); }}>
        <h3 id="dlg-titulo">¿Eliminar tarea?</h3>
        <p id="dlg-texto" className="i2h-dialogo__texto">
          Se eliminarán «{nombre}» y su checklist. Esta acción es irreversible.
        </p>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <div className="i2h-acciones">
          <Boton variante="secundario" autoFocus disabled={pendiente} onClick={() => dialogo.current?.close()}>
            Cancelar
          </Boton>
          <Boton variante="destructivo" disabled={pendiente} onClick={confirmar}>
            {pendiente ? "Eliminando…" : "Eliminar tarea"}
          </Boton>
        </div>
      </dialog>
    </>
  );
}
