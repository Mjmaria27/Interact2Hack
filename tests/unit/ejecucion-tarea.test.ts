import { describe, expect, it } from "vitest";
import { cambiarMarca, prepararSolicitudEscritura, resumirBorrador } from "@/app/estudiante/tareas/[id]/borrador-checklist";
import { bloqueoPorVencimiento, presentarResultadoEscritura, validarSolicitudEscritura, type PasoGuardado } from "@/domain/ejecucion-tarea";

const tareaId = "74a3ce62-b9c2-4c17-a5dd-aa949ae9df09";
const propioId = "eaabf15b-6fc3-40bd-9555-c4ec8d6cc740";
const ajenoId = "8da00e11-2df5-448b-9763-04390c6cb338";
const pendienteId = "8caed7ff-8777-4d55-9d27-ff337effd7bb";
const marcadoEn = "2026-12-11T15:24:12.123456+00:00";
const pasos: PasoGuardado[] = [
  { id: propioId, texto: "Preparar", orden: 1, marcadoEn, marcadoPor: "Ana", marcaPropia: true },
  { id: ajenoId, texto: "Conectar", orden: 2, marcadoEn, marcadoPor: "Luis", marcaPropia: false },
  { id: pendienteId, texto: "Probar", orden: 3, marcadoEn: null, marcadoPor: null, marcaPropia: false },
];
const cambioPendiente = {
  pasoId: pendienteId,
  marcado: true,
  esperado: { texto: "Probar", orden: 3, marcadoEn: null },
};

describe("Contrato de ejecución de tareas", () => {
  it("distingue guardar avance de confirmar un checklist que puede estar guardado por completo", () => {
    expect(validarSolicitudEscritura({ operacion: "guardar", tareaId, pasos: [cambioPendiente] }).success).toBe(true);
    expect(validarSolicitudEscritura({ operacion: "confirmar", tareaId, pasos: [] }).success).toBe(true);
  });

  it.each([
    { tareaId: "inválida" },
    { pasos: [{ ...cambioPendiente, pasoId: "inválido" }] },
    { pasos: [{ ...cambioPendiente, marcado: "true" }] },
    { pasos: [{ ...cambioPendiente, marcado: false }] },
    { pasos: [{ ...cambioPendiente, esperado: { ...cambioPendiente.esperado, marcadoEn: "ayer" } }] },
    { pasos: [cambioPendiente, { ...cambioPendiente, pasoId: pendienteId.toUpperCase() }] },
    { pasos: [{ ...cambioPendiente, marcadoPor: "Otro usuario" }] },
    { observaciones: { esperado: "Igual", valor: "Igual" } },
    { observaciones: { esperado: null, valor: "  " } },
    { indicacionesAdmin: "Dato fuera del contrato" },
  ])("rechaza campos inválidos o fuera del contrato %#", (sobrescritura) => {
    const entrada = { operacion: "guardar", tareaId, pasos: [cambioPendiente], ...sobrescritura };
    expect(validarSolicitudEscritura(entrada).success).toBe(false);
  });

  it("prepara solo cambios válidos respecto de la base e incluye la marca previa exacta", () => {
    const cambios = cambiarMarca(pasos, new Map(), propioId, false);
    const borrador = resumirBorrador(pasos, new Map([
      ...cambios,
      [ajenoId, false],
      [pendienteId, false],
      ["desconocido", true],
    ]));

    expect(prepararSolicitudEscritura("guardar", tareaId, borrador, null, "")).toEqual({
      success: true,
      data: {
        operacion: "guardar",
        tareaId,
        pasos: [{ pasoId: propioId, marcado: false, esperado: { texto: "Preparar", orden: 1, marcadoEn } }],
      },
    });
  });

  it.each([
    [null, "", {}],
    ["Texto existente", "Texto existente", {}],
    ["  ", "  ", {}],
    [null, "  ", {}],
    [null, "Comentario nuevo", { observaciones: { esperado: null, valor: "Comentario nuevo" } }],
    ["Anterior", "Actualizado", { observaciones: { esperado: "Anterior", valor: "Actualizado" } }],
    ["Anterior", "", { observaciones: { esperado: "Anterior", valor: null } }],
  ] as const)("distingue observaciones guardadas %s y texto local %s", (guardadas, local, esperado) => {
    const borrador = resumirBorrador(pasos, new Map());
    expect(prepararSolicitudEscritura("guardar", tareaId, borrador, guardadas, local)).toEqual({
      success: true,
      data: { operacion: "guardar", tareaId, pasos: [], ...esperado },
    });
  });

  it("prepara la confirmación con los cambios finales del borrador", () => {
    const borrador = resumirBorrador(pasos, cambiarMarca(pasos, new Map(), pendienteId, true));
    expect(prepararSolicitudEscritura("confirmar", tareaId, borrador, null, "")).toMatchObject({
      success: true,
      data: { operacion: "confirmar", pasos: [cambioPendiente] },
    });
  });

  it("distingue el avance guardado de una confirmación exitosa", () => {
    const progreso = { tareaId, pasos, observaciones: null, iniciadaEn: marcadoEn };
    expect(presentarResultadoEscritura({ estado: "guardada", progreso })).toMatchObject({
      tipo: "exito", siguiente: "actualizar_borrador",
    });
    expect(presentarResultadoEscritura({ estado: "confirmada", progreso, terminadaEn: marcadoEn })).toMatchObject({
      tipo: "exito", siguiente: "mostrar_lectura",
    });
  });

  it.each([
    ["conflicto", "revisar_cambios"],
    ["sin_asignacion", "volver_al_listado"],
    ["terminada", "mostrar_lectura"],
    ["vencida_sin_inicio", "mostrar_lectura"],
    ["inicio_no_verificable", "mostrar_lectura"],
    ["pasos_pendientes", "revisar_cambios"],
    ["error_recuperable", "verificar_y_reintentar"],
    ["datos_invalidos", "revisar_cambios"],
  ] as const)("el resultado %s se muestra como error y orienta a %s", (estado, siguiente) => {
    expect(presentarResultadoEscritura({ estado })).toMatchObject({ tipo: "error", siguiente });
  });

  it("mantiene habilitada la lectura editable de una vencida con inicio válido, aunque el plazo se haya adelantado", () => {
    expect(bloqueoPorVencimiento(true, marcadoEn, true)).toBeNull();
  });

  it("distingue inicio histórico no verificable de una tarea que venció sin iniciar", () => {
    expect(bloqueoPorVencimiento(true, null, true)).toEqual({ estado: "inicio_no_verificable" });
    expect(bloqueoPorVencimiento(true, null, false)).toEqual({ estado: "vencida_sin_inicio" });
    expect(bloqueoPorVencimiento(false, null, false)).toBeNull();
    expect(bloqueoPorVencimiento(true, undefined, false)).toBeNull();
  });
});
