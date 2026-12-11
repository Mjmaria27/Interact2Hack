"use client";

import { useRef } from "react";
import { Boton } from "@/components/ui/Boton";
import { BotonEnvio } from "@/components/ui/BotonEnvio";

/**
 * Eliminar con diálogo de confirmación (DESIGN.md §5.9). Usa <dialog> nativo: atrapa el foco, se cierra con Esc y
 * devuelve el foco al botón que lo abrió. «Cancelar» recibe el foco al abrir. Solo se muestra cuando la tarea
 * se puede eliminar; la base de datos vuelve a comprobarlo (R17, R19).
 */
export function BotonEliminar({ accion, nombre }: { accion: () => Promise<void>; nombre: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Boton variante="destructivo" onClick={() => dialogo.current?.showModal()}>
        Eliminar tarea
      </Boton>
      <dialog ref={dialogo} className="i2h-dialogo" aria-labelledby="dlg-titulo" aria-describedby="dlg-texto">
        <h3 id="dlg-titulo">¿Eliminar tarea?</h3>
        <p id="dlg-texto" className="i2h-dialogo__texto">
          Se eliminará «{nombre}». Esta acción no se puede deshacer.
        </p>
        <form action={accion} className="i2h-acciones">
          <Boton variante="secundario" autoFocus onClick={() => dialogo.current?.close()}>
            Cancelar
          </Boton>
          <BotonEnvio variante="destructivo" textoCargando="Eliminando…">
            Eliminar
          </BotonEnvio>
        </form>
      </dialog>
    </>
  );
}
