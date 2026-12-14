import { describe, expect, it } from "vitest";
import { lugarPermitido, LUGARES, opcionesMinutos } from "@/domain/ubicacion-horario";
import { datetimeLocalAIso, isoADatetimeLocal } from "@/domain/formato";
describe("Edición de lugar y horario", () => {
  it("limita las altas al catálogo y conserva únicamente el valor histórico de la tarea", () => {
    expect(LUGARES).toEqual(["Hall Principal", "Teatro Calderon de la Barca", "Teatro Casa Blanca"]);
    for (const lugar of LUGARES) expect(lugarPermitido(lugar, "Laboratorio")).toBe(true);
    expect(lugarPermitido("Laboratorio")).toBe(false);
    expect(lugarPermitido("Laboratorio", "Laboratorio")).toBe(true);
    expect(lugarPermitido("Otro", "Laboratorio")).toBe(false);
  });
  it("conserva minutos heredados sin duplicar los múltiplos de cinco", () => {
    expect(opcionesMinutos("15")).toHaveLength(12);
    expect(opcionesMinutos("07").slice(0, 4)).toEqual(["00", "05", "07", "10"]);
  });
  it("conserva la fecha local aunque UTC cambie de año", () => {
    const local = "2027-12-31T23:57";
    const iso = datetimeLocalAIso(local)!;
    expect(new Date(iso).toISOString()).toBe("2028-01-01T04:57:00.000Z");
    expect(isoADatetimeLocal(iso)).toBe(local);
  });
});
