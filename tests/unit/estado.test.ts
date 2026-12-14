import { describe, expect, it } from "vitest";
import { agruparPorEstado, calcularEstado, UMBRAL_POR_VENCER_MS } from "@/domain/estado";
import { formatearDuracion, formatearHora, formatearVencimiento, tiempoRelativo } from "@/domain/formato";

const vence = new Date("2026-12-02T19:30:00Z"); // 14:30 en Ecuador (UTC-5)
const antes = (ms: number) => new Date(vence.getTime() - ms);
const t = (o: Partial<{ terminada: boolean; tieneResponsables: boolean }> = {}) => ({
  terminada: false,
  tieneResponsables: true,
  venceEn: vence,
  ...o,
});

describe("R33/R34 · umbrales", () => {
  it("el umbral es de 30 minutos", () => expect(UMBRAL_POR_VENCER_MS).toBe(30 * 60 * 1000));
  it("más de 30 min antes: no está por vencer", () => {
    expect(calcularEstado(t(), antes(UMBRAL_POR_VENCER_MS + 1))).toBe("en_ejecucion");
  });
  it("exactamente 30 min antes: por vencer (instante incluido)", () => {
    expect(calcularEstado(t(), antes(UMBRAL_POR_VENCER_MS))).toBe("por_vencer");
  });
  it("un milisegundo antes de la hora límite: por vencer", () => {
    expect(calcularEstado(t(), antes(1))).toBe("por_vencer");
  });
  it("en el instante exacto de la hora límite: vencida (no por vencer)", () => {
    expect(calcularEstado(t(), vence)).toBe("vencida");
  });
  it("después de la hora límite: vencida", () => {
    expect(calcularEstado(t(), new Date(vence.getTime() + 60000))).toBe("vencida");
  });
});

describe("R35 · precedencia", () => {
  const holgado = antes(3 * 3600 * 1000);
  const cerca = antes(10 * 60 * 1000);
  const pasado = new Date(vence.getTime() + 3600 * 1000);

  it("terminada gana a todo, incluso vencida o sin responsables", () => {
    expect(calcularEstado(t({ terminada: true }), pasado)).toBe("terminada");
    expect(calcularEstado(t({ terminada: true, tieneResponsables: false }), cerca)).toBe("terminada");
  });
  it("con responsables y tiempo: en ejecución, aunque no tenga pasos marcados (R32)", () => {
    expect(calcularEstado(t(), holgado)).toBe("en_ejecucion");
  });
  it("sin responsables y con tiempo: sin asignar", () => {
    expect(calcularEstado(t({ tieneResponsables: false }), holgado)).toBe("sin_asignar");
  });
  it("sin responsables pero por vencer o vencida: conserva ese estado (R35, R39)", () => {
    expect(calcularEstado(t({ tieneResponsables: false }), cerca)).toBe("por_vencer");
    expect(calcularEstado(t({ tieneResponsables: false }), pasado)).toBe("vencida");
  });
  it("vencida o por vencer con responsables no pasan a en ejecución", () => {
    expect(calcularEstado(t(), pasado)).toBe("vencida");
    expect(calcularEstado(t(), cerca)).toBe("por_vencer");
  });
  it("acepta fechas ISO", () => {
    expect(calcularEstado({ terminada: false, venceEn: vence.toISOString(), tieneResponsables: true }, cerca)).toBe(
      "por_vencer",
    );
  });
});

describe("R37 · agrupación y orden", () => {
  const mk = (id: string, estado: Parameters<typeof agruparPorEstado>[0][number]["estado"], min: number) => ({
    id,
    estado,
    venceEn: new Date(vence.getTime() + min * 60000),
  });
  const grupos = agruparPorEstado([
    mk("t1", "terminada", 0),
    mk("pv-lejos", "por_vencer", 20),
    mk("ve", "vencida", -5),
    mk("sa", "sin_asignar", 300),
    mk("pv-cerca", "por_vencer", 5),
    mk("ee", "en_ejecucion", 200),
  ]);
  it("los grupos van en el orden vencidas, por vencer, en ejecución, sin asignar, terminadas", () => {
    expect(grupos.map((g) => g.estado)).toEqual(["vencida", "por_vencer", "pendiente", "en_ejecucion", "sin_asignar", "terminada"]);
  });
  it("«por vencer» va de la hora límite más cercana a la más lejana (S-25)", () => {
    expect(grupos[1].tareas.map((x) => x.id)).toEqual(["pv-cerca", "pv-lejos"]);
  });
  it("una tarea aparece en un solo grupo", () => {
    expect(grupos.flatMap((g) => g.tareas).length).toBe(6);
  });
  it("incluye los grupos vacíos", () => {
    expect(agruparPorEstado([]).every((g) => g.tareas.length === 0)).toBe(true);
  });
});

describe("formato (hora de Ecuador, S-18)", () => {
  it("convierte UTC a hora de Ecuador", () => expect(formatearHora(vence)).toBe("14:30"));
  it("duraciones", () => {
    expect(formatearDuracion(12 * 60000)).toBe("12 min");
    expect(formatearDuracion(90 * 60000)).toBe("1 h 30 min");
    expect(formatearDuracion(2 * 24 * 3600000)).toBe("2 d");
    expect(formatearDuracion(10000)).toBe("menos de 1 min");
  });
  it("tiempo relativo", () => {
    expect(tiempoRelativo(vence, antes(12 * 60000))).toBe("Vence en 12 min");
    expect(tiempoRelativo(vence, new Date(vence.getTime() + 5 * 60000))).toBe("Venció hace 5 min");
  });
  it("vencimiento: solo hora si es hoy; con fecha si es otro día", () => {
    expect(formatearVencimiento(vence, antes(3600000))).toBe("14:30");
    expect(formatearVencimiento(vence, new Date(vence.getTime() - 48 * 3600000))).toMatch(/14:30$/);
    expect(formatearVencimiento(vence, new Date(vence.getTime() - 48 * 3600000))).not.toBe("14:30");
  });
});

import { etiquetaDia, formatearDiaCompleto } from "@/domain/formato";

describe("etiqueta de día (hora de Ecuador)", () => {
  const ahora = new Date("2026-12-02T20:00:00Z"); // 15:00 del 2 dic en Ecuador
  it("hoy, mañana y ayer", () => {
    expect(etiquetaDia("2026-12-03T03:00:00Z", ahora)).toBe("Hoy"); // 22:00 del 2 dic
    expect(etiquetaDia("2026-12-03T06:00:00Z", ahora)).toBe("Mañana"); // 01:00 del 3 dic
    expect(etiquetaDia("2026-12-02T03:00:00Z", ahora)).toBe("Ayer"); // 22:00 del 1 dic
  });
  it("otro día: fecha corta", () => expect(etiquetaDia("2026-12-10T15:00:00Z", ahora)).toMatch(/10/));
  it("día completo", () => expect(formatearDiaCompleto(ahora)).toMatch(/^Miércoles/));
});

it("distingue una asignación pendiente, el inicio compartido y la actividad histórica", () => {
  const ahora = new Date(0);
  const base = { venceEn: new Date(3600000), tieneResponsables: true, terminada: false, iniciadaEn: null };
  expect(calcularEstado(base, ahora)).toBe("pendiente");
  expect(calcularEstado({ ...base, iniciadaEn: ahora.toISOString() }, ahora)).toBe("en_ejecucion");
  expect(calcularEstado({ ...base, tieneActividad: true }, ahora)).toBe("en_ejecucion");
  expect(calcularEstado(base, new Date(1800000))).toBe("por_vencer");
  expect(calcularEstado(base, base.venceEn)).toBe("vencida");
  expect(calcularEstado({ ...base, tieneResponsables: false }, ahora)).toBe("sin_asignar");
});
