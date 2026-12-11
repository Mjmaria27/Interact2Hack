
import { describe, expect, it } from "vitest";
import { calcularEstadoTarea } from "@/domain/estado-tarea";

const ahora = new Date("2026-12-02T15:00:00Z");

describe("calcularEstadoTarea — PRD R31-R35", () => {
  it("prioriza terminada aunque haya vencido", () => {
    expect(
      calcularEstadoTarea(
        {
          vence_en: "2026-12-02T14:00:00Z",
          terminada_en: "2026-12-02T14:30:00Z",
          cantidadResponsables: 1,
        },
        ahora,
      ),
    ).toBe("terminada");
  });

  it("marca vencida al llegar exactamente a la hora límite", () => {
    expect(
      calcularEstadoTarea(
        {
          vence_en: "2026-12-02T15:00:00Z",
          terminada_en: null,
          cantidadResponsables: 1,
        },
        ahora,
      ),
    ).toBe("vencida");
  });

  it("marca por vencer exactamente 30 minutos antes", () => {
    expect(
      calcularEstadoTarea(
        {
          vence_en: "2026-12-02T15:30:00Z",
          terminada_en: null,
          cantidadResponsables: 1,
        },
        ahora,
      ),
    ).toBe("por_vencer");
  });

  it("marca en ejecución cuando tiene responsables y faltan más de 30 minutos", () => {
    expect(
      calcularEstadoTarea(
        {
          vence_en: "2026-12-02T16:00:00Z",
          terminada_en: null,
          cantidadResponsables: 2,
        },
        ahora,
      ),
    ).toBe("en_ejecucion");
  });

  it("marca sin asignar cuando no tiene responsables y aún no está por vencer", () => {
    expect(
      calcularEstadoTarea(
        {
          vence_en: "2026-12-02T16:00:00Z",
          terminada_en: null,
          cantidadResponsables: 0,
        },
        ahora,
      ),
    ).toBe("sin_asignar");
  });

  it("prioriza vencida incluso si no tiene responsables", () => {
    expect(
      calcularEstadoTarea(
        {
          vence_en: "2026-12-02T14:00:00Z",
          terminada_en: null,
          cantidadResponsables: 0,
        },
        ahora,
      ),
    ).toBe("vencida");
  });
});
