import { LUGARES, opcionesMinutos } from "@/domain/ubicacion-horario";
type Props = {
  lugar: string;
  anterior: string;
  vence: string;
  errores: Record<string, string>;
  cambiarLugar: (valor: string) => void;
  cambiarVence: (valor: string) => void;
  yaPaso: boolean;
};
export function UbicacionHorario({
  lugar,
  anterior,
  vence,
  errores,
  cambiarLugar,
  cambiarVence,
  yaPaso,
}: Props) {
  const [fecha, hora = ""] = vence.split("T");
  const [hh = "", mm = ""] = hora.split(":");
  const horas = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const opciones = (lista: string[]) => lista.map((o) => <option key={o}>{o}</option>);
  const ayuda = { "aria-invalid": !!errores.vence, "aria-describedby": "ayuda-vence" };
  return (
    <>
      <div className="i2h-campo">
        <label htmlFor="lugar" className="i2h-etiqueta">
          Lugar (obligatorio)
        </label>
        <select
          required
          name="lugar"
          id="lugar"
          value={lugar}
          onChange={(e) => cambiarLugar(e.target.value)}
          aria-invalid={!!errores.lugar}
          aria-describedby={errores.lugar ? "error-lugar" : undefined}
        >
          <option disabled hidden value="">
            Selecciona un lugar
          </option>
          {anterior && !LUGARES.includes(anterior) && <option value={anterior}>{anterior} (actual)</option>}
          {LUGARES.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        {errores.lugar && (
          <p className="i2h-error" id="error-lugar">
            {errores.lugar}
          </p>
        )}
      </div>
      <fieldset className="horario">
        <legend>Vencimiento · Ecuador (24 h)</legend>
        <div className="fecha">
          <label>
            Fecha
            <input
              required
              type="date"
              id="fecha"
              value={fecha}
              {...ayuda}
              onClick={(e) => {
                if (e.isTrusted && window.self === window.top) e.currentTarget.showPicker?.();
              }}
              onChange={(e) => cambiarVence(e.target.value + "T" + hh + ":" + mm)}
            />
          </label>
          <label>
            Hora
            <select
              aria-label="Hora"
              required
              value={hh}
              {...ayuda}
              onChange={(e) => cambiarVence(fecha + "T" + e.target.value + ":" + mm)}
            >
              <option disabled value="">
                HH
              </option>
              {opciones(horas)}
            </select>
          </label>
          <label>
            Minuto
            <select
              aria-label="Minuto"
              required
              value={mm}
              {...ayuda}
              onChange={(e) => cambiarVence(fecha + "T" + hh + ":" + e.target.value)}
            >
              <option disabled value="">
                MM
              </option>
              {opciones(opcionesMinutos(mm))}
            </select>
          </label>
        </div>
        <input type="hidden" name="vence" value={vence} />
        <p id="ayuda-vence" className={errores.vence ? "i2h-error" : "i2h-ayuda"}>
          {errores.vence ??
            (yaPaso
              ? "Esa hora ya pasó: la tarea aparecerá como vencida. (Hora de Ecuador.)"
              : "Fecha y hora obligatorias · America/Guayaquil")}
        </p>
      </fieldset>
    </>
  );
}
