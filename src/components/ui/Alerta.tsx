import type { ReactNode } from "react";
import { IconoAlerta, IconoInfo } from "./iconos";

export type TipoAlerta = "error" | "vencida" | "info";

/**
 * Alerta con icono, título/texto y color (nunca solo color, D-15). El `error` usa role="alert";
 * los demás tipos son informativos. Las acciones («Reintentar») se pasan como `accion`.
 */
export function Alerta({
  tipo = "info",
  titulo,
  children,
  accion,
}: {
  tipo?: TipoAlerta;
  titulo?: string;
  children?: ReactNode;
  accion?: ReactNode;
}) {
  return (
    <div className={`i2h-alerta i2h-alerta--${tipo}`} role={tipo === "error" ? "alert" : undefined}>
      {tipo === "info" ? <IconoInfo /> : <IconoAlerta />}
      <div className="i2h-alerta__cuerpo">
        {titulo && <span className="i2h-alerta__titulo">{titulo}</span>}
        {children && <span>{children}</span>}
        {accion}
      </div>
    </div>
  );
}

export { AvisoExito } from "./AvisoExito";
