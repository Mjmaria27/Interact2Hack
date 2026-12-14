"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useAvisoPendiente } from "./ContextoAdmin";
import { UbicacionHorario } from "./UbicacionHorario";
import { useRouter } from "next/navigation";
import type { abrirEdicionAccion, EstadoFormulario, renovarEdicionAccion } from "@/app/admin/tareas/actions";
import { Alerta } from "@/components/ui/Alerta";
import { Boton, BotonEnlace } from "@/components/ui/Boton";
import { AreaTexto } from "@/components/ui/Campo";
import { IconoAlerta } from "@/components/ui/iconos";
import { datetimeLocalAIso } from "@/domain/formato";
import { LIMITES, validarTarea } from "@/domain/tarea-form";
import type { Estudiante } from "@/server/tareas-escritura";

export type PasoInicial = { id?: string; texto: string; marcado?: boolean; marcadoPor?: string | null };
export type ValoresIniciales = {
  descripcion: string;
  lugar: string;
  vence: string;
  pasos: PasoInicial[];
  responsables: string[];
};

/** ¿La hora indicada (de Ecuador) ya pasó? Solo informa: crear una tarea ya vencida no está definido en el PRD (A-06). */
function esPasado(valor: string): boolean {
  const iso = datetimeLocalAIso(valor);
  return iso !== null && new Date(iso).getTime() <= Date.now();
}

type PasoUI = PasoInicial & { clave: string };
let contador = 0;
const nuevaClave = () => `p${++contador}`;

const ETIQUETA_CAMPO: Record<string, string> = {
  descripcion: "Descripción",
  lugar: "Lugar",
  indicacionesAdmin: "Indicaciones del administrador",
  vence: "Vencimiento",
  pasos: "Checklist",
  responsables: "Responsables",
};

/**
 * Formulario de tarea (DESIGN.md §5.4), organizado en secciones: datos, checklist y responsables.
 * Validación inmediata con el mismo esquema que el servidor (`validarTarea`), que vuelve a validar al enviar.
 * Un único botón primario por vista (D-10). La acción del servidor crea o actualiza con la sesión del usuario (RLS).
 */
export function FormularioTarea({
  estudiantes,
  accion,
  inicial,
  yaPasoInicial = false,
  etiquetaEnvio,
  cancelarHref,
  permiteIndicaciones = false,
  edicion,
}: {
  estudiantes: Estudiante[];
  accion: (previo: EstadoFormulario, fd: FormData) => Promise<EstadoFormulario>;
  inicial: ValoresIniciales;
  yaPasoInicial?: boolean;
  etiquetaEnvio: string;
  cancelarHref: string;
  permiteIndicaciones?: boolean;
  edicion?: {
    abrir: () => ReturnType<typeof abrirEdicionAccion>;
    renovar: (token: string) => ReturnType<typeof renovarEdicionAccion>;
    liberar: (token: string) => ReturnType<typeof renovarEdicionAccion>;
  };
}) {
  const router = useRouter();
  const avisoRef = useAvisoPendiente();
  const [estado, enviar, pendiente] = useActionState(async (previo: EstadoFormulario, fd: FormData) => {
    const resultado = await accion(previo, fd);
    if (resultado.destino) {
      if (avisoRef) avisoRef.current = { destino: resultado.destino };
      router.push(resultado.destino);
    }
    return resultado;
  }, {});
  const [descripcion, setDescripcion] = useState(inicial.descripcion);
  const [lugar, setLugar] = useState(inicial.lugar);
  const [indicacionesAdmin, setIndicacionesAdmin] = useState("");
  const [vence, setVence] = useState(inicial.vence);
  const [yaPaso, setYaPaso] = useState(yaPasoInicial);
  const [pasos, setPasos] = useState<PasoUI[]>(() =>
    (inicial.pasos.length > 0 ? inicial.pasos : [{ texto: "" }]).map((p, i) => ({ ...p, clave: `inicial-${i}` })),
  );
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set(inicial.responsables));
  const [filtro, setFiltro] = useState("");
  const [erroresCliente, setErroresCliente] = useState<Record<string, string> | null>(null);
  const resumen = useRef<HTMLDivElement>(null);
  const ultimoPaso = useRef<string | null>(null);
  const [base, setBase] = useState(inicial);
  const [token, setToken] = useState<string>();
  const [versionActual, setVersionActual] = useState<ValoresIniciales>();
  const [borradorAnterior, setBorradorAnterior] = useState<ValoresIniciales>();
  const [verificando, setVerificando] = useState(Boolean(edicion));
  const [avisoBloqueo, setAvisoBloqueo] = useState("");
  const [estadoRevisado, setEstadoRevisado] = useState<EstadoFormulario>();
  const apertura = useRef<ReturnType<typeof abrirEdicionAccion> | null>(null);
  const inicialDeApertura = useRef(inicial);
  const abrirInicial = useRef(edicion?.abrir);
  const abrir = edicion?.abrir;
  const renovar = edicion?.renovar;
  const perdidoAlGuardar = estado.bloqueoPerdido && estadoRevisado !== estado;
  const puedeGuardar = !edicion || Boolean(token && !versionActual && !perdidoAlGuardar && !verificando);

  useEffect(() => {
    if (!abrirInicial.current) return;
    let activo = true;
    apertura.current ??= abrirInicial.current();
    apertura.current.then((resultado) => {
      if (!activo) return;
      if (resultado.estado === "vigente") {
        setToken(resultado.token);
        if (JSON.stringify(resultado.actual) !== JSON.stringify(inicialDeApertura.current)) setVersionActual(resultado.actual);
      } else {
        setAvisoBloqueo("No se pudo reservar la edición. La tarea puede estar ocupada o cerrada.");
      }
    }).catch(() => {
      if (activo) setAvisoBloqueo("No se pudo comprobar el bloqueo de edición.");
    }).finally(() => {
      if (activo) setVerificando(false);
    });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    if (!renovar || !token || perdidoAlGuardar) return;
    let activo = true;
    let enCurso = false;
    async function comprobar() {
      if (enCurso || document.visibilityState !== "visible" || !renovar || !token) return;
      enCurso = true;
      try {
        const resultado = await renovar(token);
        if (activo && resultado.estado === "perdido") {
          setToken(undefined);
          setVersionActual(undefined);
          setAvisoBloqueo("Se perdió el bloqueo de edición. Tus cambios siguen en el formulario.");
        }
      } catch {
        // Se vuelve a intentar en el siguiente intervalo o al regresar a la pestaña.
      } finally {
        enCurso = false;
      }
    }
    const intervalo = window.setInterval(comprobar, 60_000);
    document.addEventListener("visibilitychange", comprobar);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", comprobar);
    };
  }, [renovar, token, perdidoAlGuardar]);

  async function recuperar() {
    if (!abrir || verificando) return;
    setVerificando(true);
    try {
      const resultado = await abrir();
      if (resultado.estado === "vigente") {
        setToken(resultado.token);
        setEstadoRevisado(estado);
        setVersionActual(JSON.stringify(resultado.actual) === JSON.stringify(base) ? undefined : resultado.actual);
        setAvisoBloqueo("");
      } else {
        setAvisoBloqueo("No se pudo recuperar la edición. La tarea puede estar ocupada o cerrada. Tu borrador se conserva.");
      }
    } catch {
      setAvisoBloqueo("No se pudo comprobar el bloqueo. Tu borrador se conserva.");
    } finally {
      setVerificando(false);
    }
  }

  function cargarVersionActual() {
    if (!versionActual) return;
    setBorradorAnterior({ descripcion, lugar, vence, pasos, responsables: [...seleccion] });
    setDescripcion(versionActual.descripcion);
    setLugar(versionActual.lugar);
    setVence(versionActual.vence);
    setYaPaso(esPasado(versionActual.vence));
    setPasos(versionActual.pasos.map((paso) => ({ ...paso, clave: nuevaClave() })));
    setSeleccion(new Set(versionActual.responsables));
    setBase(versionActual);
    setVersionActual(undefined);
    setErroresCliente(null);
  }

  async function cancelarEdicion() {
    setVerificando(true);
    try {
      const primera = token ? null : await apertura.current;
      const actual = token ?? (primera?.estado === "vigente" ? primera.token : undefined);
      if (actual) await edicion?.liberar(actual);
    } catch {
      // Si la conexión falla, PostgreSQL deja caducar el bloqueo.
    } finally {
      router.push(cancelarHref);
    }
  }

  // Un error desaparece en cuanto se edita su campo; se recalcula al enviar.
  const [corregidos, setCorregidos] = useState<Set<string>>(new Set());
  const corregir = (campo: string) => setCorregidos((s) => (s.has(campo) ? s : new Set(s).add(campo)));
  const errores = Object.fromEntries(
    Object.entries(erroresCliente ?? estado.errores ?? {}).filter(([c]) => !corregidos.has(c)),
  );
  const hayErrores = Object.keys(errores).length > 0;

  // Foco al resumen de errores cuando aparecen (DESIGN.md §5.4).
  useEffect(() => {
    if (hayErrores) resumen.current?.focus();
  }, [hayErrores, errores.descripcion, errores.lugar, errores.vence, errores.pasos, errores.indicacionesAdmin]);

  useEffect(() => {
    if (ultimoPaso.current) {
      document.querySelector<HTMLInputElement>(`[data-paso="${ultimoPaso.current}"]`)?.focus();
      ultimoPaso.current = null;
    }
  }, [pasos.length]);


  function alEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!puedeGuardar || pendiente) return;
    const entrada = {
      descripcion,
      lugar,
      ...(permiteIndicaciones && { indicacionesAdmin }),
      vence,
      pasos: pasos.map((p) => ({ id: p.id, texto: p.texto })),
      responsables: [...seleccion],
    };
    const v = validarTarea(entrada);
    if (!v.ok) {
      setErroresCliente(v.errores);
      setCorregidos(new Set());
      return;
    }
    setErroresCliente(null);
    setCorregidos(new Set());
    const fd = new FormData();
    fd.set("descripcion", descripcion);
    fd.set("lugar", lugar);
    if (permiteIndicaciones) fd.set("indicacionesAdmin", indicacionesAdmin);
    fd.set("vence", vence);
    fd.set("pasos", JSON.stringify(entrada.pasos));
    if (token) fd.set("tokenBloqueo", token);
    seleccion.forEach((id) => fd.append("responsables", id));
    startTransition(() => enviar(fd));
  }

  const irACampo = (campo: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const el = campo === "vence"
      ? document.querySelector<HTMLElement>(".fecha :invalid") ?? document.getElementById("fecha")
      : campo === "pasos"
        ? document.querySelector<HTMLElement>("[data-paso]")
        : campo === "responsables"
          ? document.getElementById("filtro-responsables")
          : document.querySelector<HTMLElement>(`[name="${campo}"]`);
    el?.focus();
  };

  const visibles = estudiantes.filter((s) => s.nombre.toLowerCase().includes(filtro.trim().toLowerCase()));
  const nombresSel = estudiantes.filter((s) => seleccion.has(s.id)).map((s) => s.nombre);

  return (
    <form onSubmit={alEnviar} noValidate className="i2h-formulario" aria-label="Formulario de tarea">
      {edicion && verificando && <p role="status">Comprobando el bloqueo de edición…</p>}
      {edicion && !verificando && (!token || perdidoAlGuardar) && (
        <Alerta tipo="error" titulo="Edición sin bloqueo"
          accion={<Boton variante="secundario" type="button" onClick={recuperar}>Recuperar edición</Boton>}>
          {avisoBloqueo || "Tus cambios siguen en el formulario. Recupera la edición para poder guardar."}
        </Alerta>
      )}
      {versionActual && (
        <Alerta tipo="info" titulo="La tarea cambió desde que abriste el editor"
          accion={<Boton variante="secundario" type="button" onClick={cargarVersionActual}>Cargar versión actual</Boton>}>
          Carga la versión actual y vuelve a aplicar los cambios que correspondan. Tu borrador quedará disponible para consultar.
        </Alerta>
      )}
      {borradorAnterior && (
        <details>
          <summary>Borrador anterior</summary>
          <p><strong>Descripción:</strong> {borradorAnterior.descripcion}</p>
          <p><strong>Lugar:</strong> {borradorAnterior.lugar}</p>
          <p><strong>Vencimiento:</strong> {borradorAnterior.vence}</p>
          <ol>{borradorAnterior.pasos.map((paso, indice) => <li key={indice}>{paso.texto}</li>)}</ol>
          <p><strong>Responsables:</strong> {borradorAnterior.responsables.map((id) => estudiantes.find((e) => e.id === id)?.nombre ?? id).join(", ")}</p>
        </details>
      )}
      {(hayErrores || estado.mensaje) && (
        <div ref={resumen} tabIndex={-1} className="i2h-errores" role="alert">
          {estado.mensaje && !hayErrores ? (
            <Alerta tipo="error" titulo="No se pudo guardar.">
              {estado.mensaje}
            </Alerta>
          ) : (
            <>
              <p className="i2h-errores__titulo">
                <IconoAlerta /> Revisa {Object.keys(errores).length === 1 ? "este campo" : "estos campos"}:
              </p>
              <ul>
                {Object.entries(errores).map(([campo, msg]) => (
                  <li key={campo}>
                    <a href={`#${campo}`} className="i2h-errores__enlace" onClick={irACampo(campo)}>
                      <strong>{ETIQUETA_CAMPO[campo] ?? campo}:</strong> {msg}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="i2h-form-grid">
        <div className="i2h-form-col">
          <section className="i2h-seccion" aria-labelledby="sec-datos">
            <h2 id="sec-datos" className="i2h-seccion__titulo">Datos de la tarea</h2>
            <AreaTexto
              etiqueta="Descripción"
              obligatorio
              name="descripcion"
              value={descripcion}
              onChange={(e) => {
                setDescripcion(e.target.value);
                corregir("descripcion");
              }}
              maxLength={LIMITES.descripcion + 100}
              ayuda="Qué hay que hacer. Es el título que se ve en el tablero."
              error={errores.descripcion}
            />
            {permiteIndicaciones && (
              <AreaTexto
                etiqueta="Indicaciones del administrador"
                name="indicacionesAdmin"
                value={indicacionesAdmin}
                onChange={(e) => {
                  setIndicacionesAdmin(e.target.value);
                  corregir("indicacionesAdmin");
                }}
                maxLength={LIMITES.indicacionesAdmin}
                ayuda="Opcionales. Los responsables las verán en el detalle de la tarea."
                error={errores.indicacionesAdmin}
              />
            )}
            <UbicacionHorario
              anterior={base.lugar}
              lugar={lugar}
              vence={vence}
              errores={errores}
              yaPaso={yaPaso}
              cambiarLugar={(valor) => { setLugar(valor); corregir("lugar"); }}
              cambiarVence={(valor) => { setVence(valor); setYaPaso(esPasado(valor)); corregir("vence"); }}
            />
          </section>

          <section className="i2h-seccion" aria-labelledby="sec-pasos">
            <h2 id="sec-pasos" className="i2h-seccion__titulo">Checklist</h2>
            <p className="i2h-ayuda">
              Al menos un paso; todos son obligatorios al ejecutar la tarea.
              {inicial.pasos.some((p) => p.marcado) && " Los pasos ya marcados no se pueden cambiar."}
            </p>
            <ol className="i2h-pasos-form">
              {pasos.map((p, i) =>
                p.marcado ? (
                  <li key={p.clave} className="i2h-paso-form i2h-paso-form--fijo">
                    <span className="i2h-paso-form__num">{i + 1}</span>
                    <span className="i2h-paso__texto">
                      <span>{p.texto}</span>
                      <span className="i2h-paso__autoria">Marcado{p.marcadoPor ? ` por ${p.marcadoPor}` : ""}: no se puede cambiar</span>
                    </span>
                  </li>
                ) : (
                  <li key={p.clave} className="i2h-paso-form">
                    <span className="i2h-paso-form__num" aria-hidden="true">{i + 1}</span>
                    <input
                      className="i2h-entrada"
                      data-paso={p.clave}
                      aria-label={`Paso ${i + 1}`}
                      value={p.texto}
                      maxLength={LIMITES.paso + 100}
                      aria-invalid={errores.pasos ? true : undefined}
                      onChange={(e) => {
                        corregir("pasos");
                        setPasos((ps) => ps.map((x) => (x.clave === p.clave ? { ...x, texto: e.target.value } : x)));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const clave = nuevaClave();
                          ultimoPaso.current = clave;
                          setPasos((ps) => {
                            const idx = ps.findIndex((x) => x.clave === p.clave);
                            return [...ps.slice(0, idx + 1), { clave, texto: "" }, ...ps.slice(idx + 1)];
                          });
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="i2h-paso-form__quitar"
                      aria-label={`Quitar paso ${i + 1}`}
                      onClick={() => setPasos((ps) => (ps.length > 1 ? ps.filter((x) => x.clave !== p.clave) : [{ ...p, texto: "" }]))}
                    >
                      ×
                    </button>
                  </li>
                ),
              )}
            </ol>
            {errores.pasos && (
              <p className="i2h-error">
                <IconoAlerta />
                <span>{errores.pasos}</span>
              </p>
            )}
            <div>
              <Boton
                variante="secundario"
                onClick={() => {
                  const clave = nuevaClave();
                  ultimoPaso.current = clave;
                  setPasos((ps) => [...ps, { clave, texto: "" }]);
                }}
              >
                + Añadir paso
              </Boton>
            </div>
          </section>
        </div>

        <div className="i2h-form-col">
          <section className="i2h-seccion" aria-labelledby="sec-resp">
            <h2 id="sec-resp" className="i2h-seccion__titulo">Responsables</h2>
            <p className="i2h-ayuda">
              Opcional: puedes guardar la tarea sin responsables y asignarla después. Varios estudiantes comparten el mismo
              checklist.
            </p>
            {edicion && seleccion.size > 0 && (
              <Boton variante="secundario" disabled={!puedeGuardar || pendiente} onClick={() => setSeleccion(new Set())}>
                Desmarcar a todos
              </Boton>
            )}
            {edicion && inicial.responsables.length > 0 && seleccion.size === 0 && (
              <p role="status">Al guardar, los estudiantes perderán el acceso y los avisos de esta tarea. La tarea se conservará.</p>
            )}
            <input
              id="filtro-responsables"
              type="search"
              className="i2h-entrada"
              placeholder="Buscar estudiante"
              aria-label="Buscar estudiante"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            />
            {estudiantes.length === 0 ? (
              <p className="i2h-meta">No hay estudiantes activos para asignar.</p>
            ) : (
              <ul className="i2h-lista-resp" tabIndex={0} aria-label="Estudiantes activos">
                {estudiantes.map((s) => (
                  <li key={s.id} hidden={!visibles.includes(s)}>
                    <label className="i2h-paso i2h-paso--interactivo">
                      <input
                        type="checkbox"
                        className="i2h-casilla"
                        checked={seleccion.has(s.id)}
                        onChange={(e) =>
                          setSeleccion((prev) => {
                            const n = new Set(prev);
                            if (e.target.checked) n.add(s.id);
                            else n.delete(s.id);
                            return n;
                          })
                        }
                      />
                      <span className="i2h-paso__texto">
                        <span>{s.nombre}</span>
                        {!s.disponible && <span className="i2h-paso__autoria">No disponible</span>}
                      </span>
                    </label>
                  </li>
                ))}
                {visibles.length === 0 && <li className="i2h-meta">Ningún estudiante coincide con la búsqueda.</li>}
              </ul>
            )}
            <p className="i2h-meta" aria-live="polite">
              {seleccion.size === 0
                ? "Sin responsables seleccionados."
                : `${seleccion.size} seleccionado${seleccion.size === 1 ? "" : "s"}: ${nombresSel.join(", ")}`}
            </p>
          </section>
        </div>
      </div>

      <div className="i2h-form-acciones">
        <Boton variante="primario" type="submit" disabled={pendiente || !puedeGuardar}>
          {pendiente ? "Guardando…" : etiquetaEnvio}
        </Boton>
        {edicion ? (
          <Boton variante="secundario" type="button" disabled={pendiente || verificando} onClick={cancelarEdicion}>Cancelar</Boton>
        ) : (
          <BotonEnlace href={cancelarHref} variante="secundario">Cancelar</BotonEnlace>
        )}
      </div>
    </form>
  );
}
