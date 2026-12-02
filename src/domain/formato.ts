// Formato de fechas y tiempos para el tablero. Hora local de Ecuador (S-18, provisional).
const ZONA = "America/Guayaquil";

const fHora = new Intl.DateTimeFormat("es-EC", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false });
const fFecha = new Intl.DateTimeFormat("es-EC", { timeZone: ZONA, day: "numeric", month: "short" });
const fCompleta = new Intl.DateTimeFormat("es-EC", {
  timeZone: ZONA,
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** «14:30» */
export const formatearHora = (iso: string | Date) => fHora.format(new Date(iso));

/** «2 dic» */
export const formatearFecha = (iso: string | Date) => fFecha.format(new Date(iso));

/** «2 de diciembre de 2026, 14:30» */
export const formatearFechaHora = (iso: string | Date) => fCompleta.format(new Date(iso));

/** Duración legible: «12 min», «1 h 30 min», «2 d». Redondea hacia abajo al minuto. */
export function formatearDuracion(ms: number): string {
  const min = Math.floor(Math.abs(ms) / 60000);
  if (min < 1) return "menos de 1 min";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
  return `${Math.floor(h / 24)} d`;
}

/** «Vence en 12 min» / «Venció hace 5 min» (R37, DESIGN.md §5.1). */
export function tiempoRelativo(venceEn: string | Date, ahora: Date = new Date()): string {
  const diff = new Date(venceEn).getTime() - ahora.getTime();
  return diff > 0 ? `Vence en ${formatearDuracion(diff)}` : `Venció hace ${formatearDuracion(diff)}`;
}

const fDia = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA });

/** Hora límite para tarjetas: «14:30» si es hoy (hora de Ecuador) y «3 dic 14:30» si es otro día. */
export function formatearVencimiento(iso: string | Date, ahora: Date = new Date()): string {
  const d = new Date(iso);
  return fDia.format(d) === fDia.format(ahora) ? formatearHora(d) : `${formatearFecha(d)} ${formatearHora(d)}`;
}

const msDia = (iso: string | Date) => Date.parse(fDia.format(new Date(iso)) + "T00:00:00Z");

/** «Hoy», «Mañana», «Ayer» o «3 dic», según el día en hora de Ecuador. */
export function etiquetaDia(iso: string | Date, ahora: Date = new Date()): string {
  const dias = Math.round((msDia(iso) - msDia(ahora)) / 86400000);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Ayer";
  return formatearFecha(iso);
}

const fDiaCompleto = new Intl.DateTimeFormat("es-EC", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });

/** «Miércoles, 2 de diciembre» */
export function formatearDiaCompleto(ahora: Date = new Date()): string {
  const t = fDiaCompleto.format(ahora);
  return t.charAt(0).toUpperCase() + t.slice(1);
}
