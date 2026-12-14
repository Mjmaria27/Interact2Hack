export const LUGARES: readonly string[] = [
  "Hall Principal",
  "Teatro Calderon de la Barca",
  "Teatro Casa Blanca",
];
export function lugarPermitido(lugar: string, anterior?: string) {
  return LUGARES.includes(lugar) || Boolean(anterior && lugar === anterior);
}
export function opcionesMinutos(actual: string) {
  const minutos = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));
  return /^[0-5]\d$/.test(actual) && !minutos.includes(actual) ? [...minutos, actual].sort() : minutos;
}
