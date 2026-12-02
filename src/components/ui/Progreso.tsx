/**
 * Barra y contador de pasos (DESIGN.md §5.10). El contador es el dato principal; la barra es decorativa
 * (aria-hidden) y se omite en tareas terminadas dentro de la tarjeta.
 */
export function Progreso({
  marcados,
  total,
  variante = "tarjeta",
  sinBarra,
  cambiosSinGuardar,
}: {
  marcados: number;
  total: number;
  variante?: "tarjeta" | "detalle";
  /** Tarjeta de tarea terminada: solo contador. */
  sinBarra?: boolean;
  /** Detalle del estudiante: muestra «Cambios sin guardar» junto al contador (R42, R43). */
  cambiosSinGuardar?: boolean;
}) {
  const proporcion = total > 0 ? Math.min(1, Math.max(0, marcados / total)) : 0;
  const texto = variante === "detalle" ? `${marcados} de ${total} pasos` : `${marcados}/${total} pasos`;
  return (
    <div className={`i2h-progreso i2h-progreso--${variante}`}>
      {!sinBarra && (
        <div className="i2h-progreso__pista" aria-hidden="true">
          <div className="i2h-progreso__relleno" style={{ width: `${proporcion * 100}%` }} />
        </div>
      )}
      <p className="i2h-progreso__contador">
        {texto}
        {cambiosSinGuardar && <span className="i2h-meta"> · Cambios sin guardar</span>}
      </p>
    </div>
  );
}
