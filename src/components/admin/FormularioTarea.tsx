"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { EstadoFormulario } from "@/app/admin/tareas/actions";
import { Alerta } from "@/components/ui/Alerta";
import { Boton, BotonEnlace } from "@/components/ui/Boton";
import { AreaTexto, Campo } from "@/components/ui/Campo";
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
  etiquetaEnvio,
  cancelarHref,
  permiteIndicaciones = false,
}: {
  estudiantes: Estudiante[];
  accion: (previo: EstadoFormulario, fd: FormData) => Promise<EstadoFormulario>;
  inicial: ValoresIniciales;
  etiquetaEnvio: string;
  cancelarHref: string;
  permiteIndicaciones?: boolean;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, {} as EstadoFormulario);
  const [descripcion, setDescripcion] = useState(inicial.descripcion);
  const [lugar, setLugar] = useState(inicial.lugar);
  const [indicacionesAdmin, setIndicacionesAdmin] = useState("");
  const [vence, setVence] = useState(inicial.vence);
  const [yaPaso, setYaPaso] = useState(() => esPasado(inicial.vence));
  const [pasos, setPasos] = useState<PasoUI[]>(() =>
    (inicial.pasos.length > 0 ? inicial.pasos : [{ texto: "" }]).map((p) => ({ ...p, clave: nuevaClave() })),
  );
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set(inicial.responsables));
  const [filtro, setFiltro] = useState("");
  const [erroresCliente, setErroresCliente] = useState<Record<string, string> | null>(null);
  const resumen = useRef<HTMLDivElement>(null);
  const ultimoPaso = useRef<string | null>(null);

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
    seleccion.forEach((id) => fd.append("responsables", id));
    startTransition(() => enviar(fd));
  }

  const irACampo = (campo: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const el =
      campo === "pasos"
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
            <Campo
              etiqueta="Lugar o aula"
              obligatorio
              name="lugar"
              value={lugar}
              onChange={(e) => {
                setLugar(e.target.value);
                corregir("lugar");
              }}
              error={errores.lugar}
            />
            <Campo
              etiqueta="Vencimiento"
              obligatorio
              type="datetime-local"
              name="vence"
              value={vence}
              onChange={(e) => {
                setVence(e.target.value);
                setYaPaso(esPasado(e.target.value));
                corregir("vence");
              }}
              ayuda={
                yaPaso
                  ? "Esa hora ya pasó: la tarea aparecerá como vencida. (Hora de Ecuador.)"
                  : "Hora de Ecuador."
              }
              error={errores.vence}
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
        <Boton variante="primario" type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : etiquetaEnvio}
        </Boton>
        <BotonEnlace href={cancelarHref} variante="secundario">
          Cancelar
        </BotonEnlace>
      </div>
    </form>
  );
}
