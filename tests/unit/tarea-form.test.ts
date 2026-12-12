import { describe, expect, it } from "vitest";
import { datetimeLocalAIso, isoADatetimeLocal } from "@/domain/formato";
import { LIMITES, validarTarea } from "@/domain/tarea-form";

const uuid = "11111111-1111-4111-8111-111111111111";
const valida = {
  descripcion: "Preparar el aula",
  lugar: "Aula 205",
  vence: "2026-12-03T14:30",
  pasos: [{ texto: "Mover mesas" }],
  responsables: [] as string[],
};

describe("validarTarea (R13, R14, S-23, S-34, S-35)", () => {
  it("acepta una tarea completa sin responsables (S-23)", () => {
    const r = validarTarea(valida);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.datos.venceEn).toBe("2026-12-03T19:30:00.000Z"); // 14:30 de Ecuador = 19:30 UTC
  });
  it("normaliza espacios y elimina pasos vacíos y responsables repetidos", () => {
    const r = validarTarea({
      ...valida,
      descripcion: "  Preparar  ",
      pasos: [{ texto: " a " }, { texto: "   " }, { texto: "b" }],
      responsables: [uuid, uuid],
    });
    expect(r.ok && r.datos.descripcion).toBe("Preparar");
    expect(r.ok && r.datos.pasos.map((p) => p.texto)).toEqual(["a", "b"]);
    expect(r.ok && r.datos.responsables).toEqual([uuid]);
  });
  it("la descripción, el lugar y el vencimiento son obligatorios", () => {
    const r = validarTarea({ ...valida, descripcion: " ", lugar: "", vence: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errores).sort()).toEqual(["descripcion", "lugar", "vence"]);
  });
  it("exige al menos un paso no vacío (S-34)", () => {
    const r = validarTarea({ ...valida, pasos: [{ texto: "" }, { texto: "  " }] });
    expect(!r.ok && r.errores.pasos).toMatch(/al menos un paso/);
  });
  it("un paso existente no puede quedar vacío", () => {
    const r = validarTarea({ ...valida, pasos: [{ id: uuid, texto: "" }] });
    expect(!r.ok && r.errores.pasos).toMatch(/no puede quedar vacío/);
  });
  it("rechaza fechas inexistentes y formatos inválidos", () => {
    expect(validarTarea({ ...valida, vence: "2026-02-31T10:00" }).ok).toBe(false);
    expect(validarTarea({ ...valida, vence: "mañana" }).ok).toBe(false);
  });
  it("respeta los límites de longitud", () => {
    expect(validarTarea({ ...valida, descripcion: "x".repeat(LIMITES.descripcion + 1) }).ok).toBe(false);
    expect(validarTarea({ ...valida, lugar: "x".repeat(LIMITES.lugar + 1) }).ok).toBe(false);
    expect(validarTarea({ ...valida, pasos: [{ texto: "x".repeat(LIMITES.paso + 1) }] }).ok).toBe(false);
  });
  it("normaliza las indicaciones opcionales y rechaza las que superan el límite", () => {
    expect(validarTarea({ ...valida, indicacionesAdmin: "  Entrada norte  " })).toMatchObject({
      ok: true, datos: { indicacionesAdmin: "Entrada norte" },
    });
    const vacias = validarTarea({ ...valida, indicacionesAdmin: "   " });
    expect(vacias.ok && vacias.datos).not.toHaveProperty("indicacionesAdmin");
    expect(validarTarea({ ...valida, indicacionesAdmin: "x".repeat(LIMITES.indicacionesAdmin + 1) })).toMatchObject({
      ok: false, errores: { indicacionesAdmin: "Máximo 1000 caracteres." },
    });
  });
  it("rechaza responsables que no son identificadores y entradas mal formadas", () => {
    expect(validarTarea({ ...valida, responsables: ["no-es-uuid"] }).ok).toBe(false);
    expect(validarTarea({ ...valida, pasos: null }).ok).toBe(false);
    expect(validarTarea(null).ok).toBe(false);
  });
  it("permite un vencimiento ya pasado (A-06 está abierto: no se inventa una restricción)", () => {
    expect(validarTarea({ ...valida, vence: "2020-01-01T08:00" }).ok).toBe(true);
  });
});

describe("hora de Ecuador (S-18)", () => {
  it("ida y vuelta entre datetime-local e ISO", () => {
    const iso = datetimeLocalAIso("2026-12-03T14:30")!;
    expect(iso).toBe("2026-12-03T19:30:00.000Z");
    expect(isoADatetimeLocal(iso)).toBe("2026-12-03T14:30");
  });
  it("cruza la medianoche correctamente", () => {
    expect(datetimeLocalAIso("2026-12-03T23:30")).toBe("2026-12-04T04:30:00.000Z");
    expect(isoADatetimeLocal("2026-12-04T04:30:00.000Z")).toBe("2026-12-03T23:30");
  });
  it("rechaza valores inválidos", () => {
    expect(datetimeLocalAIso("")).toBeNull();
    expect(datetimeLocalAIso("2026-13-01T10:00")).toBeNull();
  });
});
