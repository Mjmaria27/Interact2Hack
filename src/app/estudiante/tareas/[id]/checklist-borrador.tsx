"use client";

import { startTransition, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alerta, AvisoExito } from "@/components/ui/Alerta";
import { Boton } from "@/components/ui/Boton";
import { AreaTexto } from "@/components/ui/Campo";
import { ChecklistEstudiante, ChecklistLectura } from "@/components/ui/Checklist";
import { Progreso } from "@/components/ui/Progreso";
import { presentarResultadoEscritura, type ResultadoEscritura, type SolicitudEscrituraTarea } from "@/domain/ejecucion-tarea";
import {
  baseTrasEscritura, bloqueoPorResultado, cambiarMarca, prepararSolicitudEscritura, reconciliarPasos, requiereRevisarProgreso,
  resumirBorrador, type BaseEjecucion, type CambiosChecklist, type LecturaEjecucion,
} from "./borrador-checklist";

export function ChecklistBorrador({ tareaId, titulo, inicial, escribirAction, consultarAction }: {
  tareaId: string;
  titulo: string;
  inicial: BaseEjecucion;
  escribirAction: (solicitud: SolicitudEscrituraTarea) => Promise<ResultadoEscritura>;
  consultarAction: (id: string) => Promise<LecturaEjecucion>;
}) {
  const router = useRouter();
  const [base, setBase] = useState(inicial);
  const [cambios, setCambios] = useState<CambiosChecklist>(() => new Map());
  const [observaciones, setObservaciones] = useState(inicial.observaciones ?? "");
  const [conflictos, setConflictos] = useState<ReturnType<typeof reconciliarPasos>["conflictos"]>(() => new Map());
  const [observacionesEnConflicto, setObservacionesEnConflicto] = useState(false);
  const [resultado, setResultado] = useState<ResultadoEscritura | null>(null);
  const [falloConsulta, setFalloConsulta] = useState(false);
  const [pendiente, setPendiente] = useState<"guardar" | "confirmar" | "consultar" | null>(null);
  const [plazoAlcanzado, setPlazoAlcanzado] = useState<string | null>(null);
  const envio = useRef(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const acciones = useRef<HTMLDivElement>(null);
  const cierre = useRef<HTMLDivElement>(null);
  const id = useId();

  const borrador = resumirBorrador(base.pasos, cambios);
  const solicitud = prepararSolicitudEscritura("guardar", tareaId, borrador, base.observaciones, observaciones);
  const observacionesEditadas = solicitud.success
    ? solicitud.data.observaciones !== undefined
    : observaciones !== (base.observaciones ?? "");
  const sinGuardar = borrador.sinGuardar || observacionesEditadas || conflictos.size > 0;
  const estadoEscritura = resultado?.estado;
  const requiereRevision = requiereRevisarProgreso(estadoEscritura);
  const bloqueo = base.bloqueo ?? (inicial.bloqueo === "terminada" ? "terminada" : null);
  const respuesta = resultado ? presentarResultadoEscritura(resultado) : null;
  const bloqueoVisible = bloqueo && bloqueo !== "terminada" && presentarResultadoEscritura({ estado: bloqueo }).mensaje;
  const motivoComun = !base.escrituraDisponible
    ? "El guardado y la confirmación aún no están disponibles en este entorno."
    : requiereRevision
      ? "Consulta el progreso guardado antes de volver a enviar."
      : conflictos.size || observacionesEnConflicto
        ? "Resuelve los cambios en conflicto antes de continuar."
        : !solicitud.success
          ? "Revisa los cambios del borrador."
          : undefined;

  useEffect(() => {
    const plazo = Date.parse(base.venceEn);
    if (base.vencida || !Number.isFinite(plazo)) return;
    let temporizador: number;
    const revisarPlazo = () => {
      const restante = plazo - Date.now();
      if (restante <= 0) setPlazoAlcanzado(base.venceEn);
      else temporizador = window.setTimeout(revisarPlazo, Math.min(restante, 2_147_483_647));
    };
    temporizador = window.setTimeout(revisarPlazo, 0);
    return () => window.clearTimeout(temporizador);
  }, [base.venceEn, base.vencida]);

  useEffect(() => {
    if (estadoEscritura && bloqueoPorResultado(estadoEscritura)) cierre.current?.focus();
    if (estadoEscritura !== "guardada" && estadoEscritura !== "confirmada") return;
    const elemento = estadoEscritura === "guardada" ? acciones.current : cierre.current;
    const mantenerVisible = () => elemento?.scrollIntoView({ block: "nearest" });
    mantenerVisible();
    window.addEventListener("resize", mantenerVisible);
    return () => window.removeEventListener("resize", mantenerVisible);
  }, [estadoEscritura]);

  function ejecutar(operacion: NonNullable<typeof pendiente>, tarea: () => Promise<void>) {
    if (envio.current) return;
    envio.current = true;
    setPendiente(operacion);
    setFalloConsulta(false);
    startTransition(async () => {
      try {
        await tarea();
      } finally {
        envio.current = false;
        setPendiente(null);
      }
    });
  }

  function escribir(operacion: SolicitudEscrituraTarea["operacion"]) {
    if (bloqueo || motivoComun || !solicitud.success) return;
    if (operacion === "guardar" ? !sinGuardar : !borrador.checklistCompleto || !dialogo.current?.open) return;

    ejecutar(operacion, async () => {
      setResultado(null);
      let respuestaServidor: ResultadoEscritura;
      try {
        respuestaServidor = await escribirAction({ ...solicitud.data, operacion });
      } catch {
        respuestaServidor = { estado: "error_recuperable" };
      }
      dialogo.current?.close();
      if (respuestaServidor.estado === "guardada" || respuestaServidor.estado === "confirmada") {
        setCambios(new Map());
        setObservaciones(respuestaServidor.progreso.observaciones ?? "");
      }
      setBase((anterior) => baseTrasEscritura(anterior, respuestaServidor));
      setResultado(respuestaServidor);
    });
  }

  function consultar() {
    ejecutar("consultar", async () => {
      let lectura: LecturaEjecucion;
      try {
        lectura = await consultarAction(tareaId);
      } catch {
        lectura = { estado: "error_recuperable" };
      }
      if (lectura.estado === "error_recuperable") {
        setFalloConsulta(true);
        return;
      }
      if (lectura.estado !== "consultada") {
        setBase((anterior) => ({ ...anterior, bloqueo: "sin_asignacion" }));
        setResultado({ estado: "sin_asignacion" });
        return;
      }

      const actual = lectura.base;
      const ajustados = reconciliarPasos(base.pasos, cambios, actual.pasos);
      setCambios(ajustados.conservados);
      setConflictos((anteriores) => new Map([...anteriores, ...ajustados.conflictos]));
      if (!observacionesEditadas) {
        setObservaciones(actual.observaciones ?? "");
        setObservacionesEnConflicto(false);
      } else {
        const valorLocal = observaciones.trim() ? observaciones : null;
        setObservacionesEnConflicto(valorLocal !== actual.observaciones
          && (observacionesEnConflicto || actual.observaciones !== base.observaciones));
      }
      setBase(actual);
      setResultado(null);
    });
  }

  function cambiar(pasoId: string, marcado: boolean) {
    if (envio.current) return;
    setCambios((actual) => cambiarMarca(base.pasos, actual, pasoId, marcado));
    if (conflictos.has(pasoId)) {
      const restantes = new Map(conflictos);
      restantes.delete(pasoId);
      setConflictos(restantes);
    }
    if (resultado?.estado === "guardada" || resultado?.estado === "datos_invalidos") setResultado(null);
  }

  const consultarDisponible = requiereRevision || bloqueo === "vencida_sin_inicio"
    || bloqueo === "inicio_no_verificable" || (bloqueo === "terminada" && resultado?.estado === "terminada");
  const aviso = estadoEscritura === "confirmada"
    ? <div ref={cierre} tabIndex={-1}>
        <AvisoExito celebrar alTerminar={() => router.replace("/estudiante")}>
          ¡Tarea completada! Buen trabajo.
        </AvisoExito>
      </div>
    : (respuesta?.tipo === "error" || bloqueoVisible) && (
      <div ref={cierre} tabIndex={-1}>
        <Alerta tipo={respuesta ? "error" : "info"}>{respuesta?.mensaje ?? bloqueoVisible}</Alerta>
      </div>
    );

  return (
    <>
      {aviso}
      {falloConsulta && <Alerta tipo="error">No se pudo consultar el progreso guardado. El borrador sigue en esta pantalla.</Alerta>}
      {consultarDisponible && (
        <div>
          <Boton disabled={pendiente !== null} onClick={consultar}>
            {pendiente === "consultar" ? "Consultando…" : "Consultar progreso guardado"}
          </Boton>
        </div>
      )}
      {!bloqueo && plazoAlcanzado === base.venceEn && (
        <div role="status">
          <Alerta tipo="vencida" titulo="Se alcanzó la hora límite">
            El servidor comprobará si todavía puedes continuar. Tu borrador sigue disponible.
          </Alerta>
        </div>
      )}

      {bloqueo ? (
        <>
          <Progreso variante="detalle" marcados={base.pasos.filter((paso) => paso.marcadoEn !== null).length} total={base.pasos.length} />
          <ChecklistLectura pasos={resumirBorrador(base.pasos, new Map()).pasos} />
          {base.observaciones && (
            <p className="estudiante-observaciones"><strong>Observaciones de ejecución:</strong> {base.observaciones}</p>
          )}
          {sinGuardar && (
            <div role="status">
              <h3>Borrador sin guardar</h3>
              {borrador.pasos.filter((paso) => paso.sinGuardar).map((paso) => (
                <p key={paso.id}>{paso.texto} · {paso.marcado ? "Marcar" : "Desmarcar"}</p>
              ))}
              {observacionesEditadas && (
                <p className="estudiante-observaciones">Observaciones del borrador: {observaciones || "Borrar el texto guardado"}</p>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div role="status" data-borrador={sinGuardar}>
            <Progreso variante="detalle" marcados={borrador.marcados} total={base.pasos.length} cambiosSinGuardar={sinGuardar} />
          </div>
          <ChecklistEstudiante
            pasos={borrador.pasos.map((paso) => pendiente ? { ...paso, bloqueado: true } : paso)}
            onCambiar={cambiar}
          />
          <AreaTexto
            etiqueta="Observaciones de ejecución"
            value={observaciones}
            disabled={pendiente !== null}
            onChange={(evento) => {
              if (envio.current) return;
              const valor = evento.target.value;
              setObservaciones(valor);
              if ((valor.trim() ? valor : null) === base.observaciones) setObservacionesEnConflicto(false);
              if (resultado?.estado === "guardada" || resultado?.estado === "datos_invalidos") setResultado(null);
            }}
          />
          {observacionesEnConflicto && (
            <div className="estudiante-bloque">
              <Alerta tipo="info" titulo="Las observaciones cambiaron mientras editabas">
                <span className="estudiante-observaciones">{base.observaciones ?? "Actualmente no hay observaciones guardadas."}</span>
              </Alerta>
              <div className="i2h-acciones">
                <Boton disabled={pendiente !== null} onClick={() => setObservacionesEnConflicto(false)}>Usar mi borrador</Boton>
                <Boton disabled={pendiente !== null} onClick={() => {
                  setObservaciones(base.observaciones ?? "");
                  setObservacionesEnConflicto(false);
                }}>Conservar texto guardado</Boton>
              </div>
            </div>
          )}
          {estadoEscritura === "guardada" && (
            <AvisoExito alTerminar={() => setResultado(null)}>Avance guardado</AvisoExito>
          )}
          <div ref={acciones} className="estudiante-bloque acciones-pasos">
            <div>
              <Boton id={`${id}-guardar`} variante={sinGuardar ? "primario" : "secundario"} disabled={pendiente !== null}
                bloqueadoPorMotivo={motivoComun ?? (!sinGuardar ? "No hay cambios que guardar." : undefined)}
                onClick={() => escribir("guardar")}>
                {pendiente === "guardar" ? "Guardando…" : "Guardar avance"}
              </Boton>
            </div>
            <div>
              <Boton id={`${id}-confirmar`} variante={sinGuardar ? "secundario" : "primario"} bloque aria-haspopup="dialog"
                disabled={pendiente !== null}
                bloqueadoPorMotivo={motivoComun ?? (!borrador.checklistCompleto ? `Pasos pendientes para confirmar: ${borrador.faltan}.` : undefined)}
                onClick={() => dialogo.current?.showModal()}>
                Confirmar tarea
              </Boton>
            </div>
          </div>
          <dialog ref={dialogo} className="i2h-dialogo" aria-labelledby={`${id}-titulo`} aria-describedby={`${id}-resumen`}
            onCancel={(evento) => { if (envio.current) evento.preventDefault(); }}>
            <h3 id={`${id}-titulo`}>¿Confirmar tarea?</h3>
            <div id={`${id}-resumen`} className="i2h-dialogo__texto">
              <p>{titulo}</p>
              <p>{borrador.marcados} de {base.pasos.length} pasos marcados.</p>
              {observaciones.trim() && <p className="estudiante-observaciones">Observaciones: {observaciones}</p>}
              <p>Al confirmar, la tarea quedará archivada y ya no podrá editarse.</p>
            </div>
            <div className="i2h-acciones">
              <Boton autoFocus disabled={pendiente !== null} onClick={() => dialogo.current?.close()}>Volver</Boton>
              <Boton variante="primario" disabled={pendiente !== null} onClick={() => escribir("confirmar")}>
                {pendiente === "confirmar" ? "Confirmando…" : "Confirmar"}
              </Boton>
            </div>
          </dialog>
        </>
      )}

      {conflictos.size > 0 && (
        <div className="estudiante-bloque">
          <Alerta titulo="Cambios en pasos que requieren revisión">
            {bloqueo ? "Estos cambios del borrador no se guardaron." : "Revisa el checklist actualizado antes de volver a marcar o desmarcar esos pasos."}
          </Alerta>
          <ul>{[...conflictos].map(([pasoId, paso]) => (
            <li key={pasoId}>{paso.texto} · {paso.marcado ? "Marcar" : "Desmarcar"}</li>
          ))}</ul>
          {!bloqueo && <div><Boton disabled={pendiente !== null} onClick={() => setConflictos(new Map())}>Descartar esos cambios</Boton></div>}
        </div>
      )}
    </>
  );
}
