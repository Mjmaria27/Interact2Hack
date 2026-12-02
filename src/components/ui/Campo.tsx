"use client";

import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { IconoAlerta, IconoOjo, IconoOjoCerrado } from "./iconos";

type Base = {
  etiqueta: string;
  obligatorio?: boolean;
  ayuda?: string;
  error?: string;
};

type PropsInput = Base & Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id">;
type PropsTextarea = Base & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "id">;

/** Envoltorio con etiqueta siempre visible, ayuda y error con icono (DESIGN.md §5.4, D-15). */
function Envoltorio({
  id,
  etiqueta,
  obligatorio,
  ayuda,
  error,
  children,
}: Base & { id: string; children: React.ReactNode }) {
  return (
    <div className="i2h-campo">
      <label className="i2h-etiqueta" htmlFor={id}>
        {etiqueta}
        {obligatorio ? " (obligatorio)" : ""}
      </label>
      {children}
      {error ? (
        <p className="i2h-error" id={`${id}-msg`}>
          <IconoAlerta />
          <span>{error}</span>
        </p>
      ) : ayuda ? (
        <p className="i2h-ayuda" id={`${id}-msg`}>
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

const describir = (id: string, error?: string, ayuda?: string) =>
  error || ayuda ? `${id}-msg` : undefined;

/** Campo de texto, correo, fecha y hora, etc. */
export function Campo({ etiqueta, obligatorio, ayuda, error, ...resto }: PropsInput) {
  const id = useId();
  return (
    <Envoltorio id={id} etiqueta={etiqueta} obligatorio={obligatorio} ayuda={ayuda} error={error}>
      <input
        {...resto}
        id={id}
        className="i2h-entrada"
        required={obligatorio}
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(id, error, ayuda)}
      />
    </Envoltorio>
  );
}

/** Área de texto (descripción, observaciones): mínimo 4 líneas, crece con el contenido. */
export function AreaTexto({ etiqueta, obligatorio, ayuda, error, ...resto }: PropsTextarea) {
  const id = useId();
  return (
    <Envoltorio id={id} etiqueta={etiqueta} obligatorio={obligatorio} ayuda={ayuda} error={error}>
      <textarea
        {...resto}
        id={id}
        className="i2h-entrada"
        rows={4}
        required={obligatorio}
        aria-invalid={error ? true : undefined}
        aria-describedby={describir(id, error, ayuda)}
      />
    </Envoltorio>
  );
}

/** Contraseña con botón «Mostrar» de 48 × 48 px dentro del campo. */
export function CampoContrasena({ etiqueta, obligatorio, ayuda, error, ...resto }: PropsInput) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Envoltorio id={id} etiqueta={etiqueta} obligatorio={obligatorio} ayuda={ayuda} error={error}>
      <div className="i2h-contrasena">
        <input
          {...resto}
          id={id}
          type={visible ? "text" : "password"}
          className="i2h-entrada i2h-entrada--contrasena"
          required={obligatorio}
          aria-invalid={error ? true : undefined}
          aria-describedby={describir(id, error, ayuda)}
        />
        <button
          type="button"
          className="i2h-contrasena__mostrar"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={visible}
        >
          {visible ? <IconoOjoCerrado /> : <IconoOjo />}
        </button>
      </div>
    </Envoltorio>
  );
}
