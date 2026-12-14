"use client";

import Link from "next/link";
import { startTransition, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { protegerBorrador } from "./navegacion";
import { marcarLeida, registrarApertura } from "./tareas/actions";

type Aviso = { id: string; tarea: string; titulo: string; fecha: string; leido: boolean };

export function Campana({ avisos }: { avisos: Aviso[] | null }) {
  const panel = useRef<HTMLDialogElement>(null);
  const [pendiente, iniciar] = useTransition();
  const [error, fallo] = useState(false);
  const nuevas = avisos?.filter((a) => !a.leido).length ?? 0;
  return (
    <>
      <button
        className="campana"
        aria-label={
          avisos ? "Notificaciones, " + nuevas + " sin leer" : "No se pudieron cargar las notificaciones"
        }
        aria-haspopup="dialog"
        onClick={() => {
          fallo(false);
          panel.current?.showModal();
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M6 10a6 6 0 0 1 12 0c0 5 3 5 3 8H3c0-3 3-3 3-8ZM10 21q2 2 4 0M12 4V2" />
        </svg>
        {nuevas > 0 && <span>{nuevas}</span>}
      </button>
      <span className="contador-avisos" role="status">
        {nuevas} notificaciones sin leer
      </span>
      <dialog ref={panel} className="avisos" aria-labelledby="avisos-titulo">
        <div className="line">
          <h2 id="avisos-titulo">Notificaciones</h2>
          <button onClick={() => panel.current?.close()} aria-label="Cerrar notificaciones">
            ×
          </button>
        </div>
        {!avisos && <p role="alert">No se pudieron consultar las notificaciones.</p>}
        {error && <p role="alert">No se pudo marcar como leída. Vuelve a intentarlo.</p>}
        {avisos?.length === 0 && <p>Aún no tienes notificaciones.</p>}
        {avisos?.map((a) => (
          <article key={a.id}>
            <small>
              {a.leido ? "Leída" : "Nueva tarea"} · {a.fecha}
            </small>
            <Link
              prefetch={false}
              href={"/estudiante/tareas/" + a.tarea}
              onNavigate={(evento) => {
                if (protegerBorrador(evento)) panel.current?.close();
              }}
            >
              {a.titulo} →
            </Link>
            {!a.leido && (
              <button
                disabled={pendiente}
                onClick={() =>
                  iniciar(async () => {
                    fallo(!(await marcarLeida(a.id).catch(() => false)));
                  })
                }
              >
                Marcar como leída
              </button>
            )}
          </article>
        ))}
      </dialog>
    </>
  );
}

// Solo una vista montada y visible inicia la tarea. Ni GET ni prefetch escriben.
export function Apertura({ id, children }: { id: string; children: ReactNode }) {
  const [estado, cambiar] = useState<"espera" | "error" | "lista">("espera");
  useEffect(() => {
    if (estado !== "espera") return;
    let activo = true;
    let enviada = false;
    function abrir() {
      if (!activo || enviada || document.visibilityState !== "visible") return;
      enviada = true;
      registrarApertura(id)
        .catch(() => false)
        .then((ok) => {
          if (activo) startTransition(() => cambiar(ok ? "lista" : "error"));
        });
    }
    document.addEventListener("visibilitychange", abrir);
    abrir();
    return () => {
      activo = false;
      document.removeEventListener("visibilitychange", abrir);
    };
  }, [estado, id]);
  if (estado === "error")
    return (
      <div role="alert">
        No se pudo comprobar la apertura. <button onClick={() => cambiar("espera")}>Reintentar</button>
      </div>
    );
  return estado === "lista" ? children : <p role="status">Consultando la tarea…</p>;
}
