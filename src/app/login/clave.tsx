"use client";
import { useState } from "react";
export function Clave() {
  const [visible, mostrar] = useState(false);
  return (
    <>
      <label htmlFor="clave">Contraseña</label>
      <div className="password">
        <input
          id="clave"
          name="contrasena"
          type={visible ? "text" : "password"}
          placeholder="Ingresa tu contraseña"
          autoComplete="current-password"
          required
        />
        <button type="button" className="toggle" aria-pressed={visible} onClick={() => mostrar(!visible)}>
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>
    </>
  );
}
