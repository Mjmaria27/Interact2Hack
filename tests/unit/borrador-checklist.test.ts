import { describe, expect, it } from "vitest";
import {
  baseTrasEscritura, cambiarMarca, reconciliarPasos, requiereRevisarProgreso, resumirBorrador, type BaseEjecucion,
} from "@/app/estudiante/tareas/[id]/borrador-checklist";
import type { PasoGuardado } from "@/domain/ejecucion-tarea";

const pasos: PasoGuardado[] = [
  { id: "propio", orden: 1, texto: "Preparar el aula", marcadoEn: "2026-12-11T10:00:00Z", marcadoPor: "Ana", marcaPropia: true },
  { id: "ajeno", orden: 2, texto: "Enchufar el proyector", marcadoEn: "2026-12-11T11:00:00Z", marcadoPor: "Luis", marcaPropia: false },
  { id: "pendiente", orden: 3, texto: "Probar el audio", marcadoEn: null, marcadoPor: null, marcaPropia: false },
];

describe("Borrador local del checklist", () => {
  it("marca un paso pendiente sin atribuirle autoría registrada y permite revertirlo", () => {
    const cambios = cambiarMarca(pasos, new Map(), "pendiente", true);
    const borrador = resumirBorrador(pasos, cambios);

    expect(borrador.pasos[2]).toMatchObject({ marcado: true, marcadoPor: null, sinGuardar: true });
    expect(borrador).toMatchObject({ marcados: 3, sinGuardar: true });
    expect(pasos[2].marcadoEn).toBeNull();
    expect(cambiarMarca(pasos, cambios, "pendiente", false).size).toBe(0);
  });

  it("permite desmarcar una marca propia y recupera su autoría al revertir el cambio", () => {
    const cambios = cambiarMarca(pasos, new Map(), "propio", false);
    const borrador = resumirBorrador(pasos, cambios);
    expect(borrador.pasos[0]).toMatchObject({ marcado: false, sinGuardar: true });
    expect(pasos[0]).toMatchObject({ marcadoEn: "2026-12-11T10:00:00Z", marcadoPor: "Ana" });

    const revertido = resumirBorrador(pasos, cambiarMarca(pasos, cambios, "propio", true));
    expect(revertido.pasos[0]).toMatchObject({ marcado: true, marcadoPor: "Ana", sinGuardar: false });
    expect(revertido.sinGuardar).toBe(false);
  });

  it("conserva una marca ajena y descarta un identificador que no pertenece a la tarea", () => {
    const cambios = new Map();
    expect(cambiarMarca(pasos, cambios, "ajeno", false)).toBe(cambios);
    expect(cambiarMarca(pasos, cambios, "inexistente", true)).toBe(cambios);
    expect(resumirBorrador(pasos, cambios).pasos[1]).toMatchObject({
      marcado: true,
      marcadoPor: "Luis",
      bloqueado: true,
      sinGuardar: false,
    });
  });

  it("mantiene los cambios en otros pasos cuando se revierte una casilla", () => {
    const primeraMarca = cambiarMarca(pasos, new Map(), "pendiente", true);
    const dosCambios = cambiarMarca(pasos, primeraMarca, "propio", false);
    const unCambio = cambiarMarca(pasos, dosCambios, "pendiente", false);
    expect([...unCambio]).toEqual([["propio", false]]);
  });

  it("exige al menos un paso y que todos estén marcados para la vista previa de confirmación", () => {
    expect(resumirBorrador([], new Map()).checklistCompleto).toBe(false);
    expect(resumirBorrador(pasos, new Map())).toMatchObject({ checklistCompleto: false, faltan: 1 });

    const completo = cambiarMarca(pasos, new Map(), "pendiente", true);
    expect(resumirBorrador(pasos, completo)).toMatchObject({ checklistCompleto: true, faltan: 0 });

    const desmarcado = cambiarMarca(pasos, completo, "propio", false);
    expect(resumirBorrador(pasos, desmarcado)).toMatchObject({ checklistCompleto: false, faltan: 1 });
  });
});

describe("Respuesta persistida y recuperación del borrador", () => {
  const base: BaseEjecucion = {
    pasos, observaciones: "Inicial", venceEn: "2026-12-11T12:00:00Z",
    vencida: false, bloqueo: null, escrituraDisponible: true,
  };
  const progreso = {
    tareaId: "tarea", pasos: pasos.slice(1), observaciones: "Servidor", iniciadaEn: null,
  };

  it("sustituye la base por el progreso guardado y deja abierta la tarea", () => {
    expect(baseTrasEscritura(base, { estado: "guardada", progreso })).toMatchObject({
      pasos: progreso.pasos, observaciones: "Servidor", bloqueo: null,
    });
  });

  it("usa la base persistida y bloquea el editor tras confirmar", () => {
    expect(baseTrasEscritura(base, {
      estado: "confirmada", progreso, terminadaEn: "2026-12-11T11:30:00Z",
    })).toMatchObject({ observaciones: "Servidor", bloqueo: "terminada" });
  });

  it.each(["conflicto", "pasos_pendientes", "error_recuperable"] as const)(
    "conserva la base y exige revisar antes de volver a escribir ante %s", (estado) => {
      expect(baseTrasEscritura(base, { estado })).toBe(base);
      expect(requiereRevisarProgreso(estado)).toBe(true);
    },
  );

  it.each(["sin_asignacion", "terminada", "vencida_sin_inicio", "inicio_no_verificable"] as const)(
    "conserva el progreso de lectura y bloquea la edición ante %s", (estado) => {
      expect(baseTrasEscritura(base, { estado })).toEqual({ ...base, bloqueo: estado });
    },
  );

  it("reconcilia cambios compatibles sin reenviar el trabajo ya guardado por otro responsable", () => {
    const cambios = new Map([["propio", false], ["pendiente", true]]);
    const actualizados = [pasos[0], pasos[1], {
      ...pasos[2], marcadoEn: "2026-12-11T11:10:00Z", marcadoPor: "Luis",
    }];
    const { conservados, conflictos } = reconciliarPasos(pasos, cambios, actualizados);
    expect([...conservados]).toEqual([["propio", false]]);
    expect(conflictos.size).toBe(0);
  });

  it("conserva como conflicto un paso editado o eliminado y una marca que volvió a cambiar", () => {
    const cambios = new Map([["propio", false], ["pendiente", true]]);
    expect([...reconciliarPasos(pasos, cambios, [
      { ...pasos[0], marcadoEn: "2026-12-11T11:45:00Z" }, pasos[1],
    ]).conflictos.keys()]).toEqual(["propio", "pendiente"]);
    expect(reconciliarPasos(pasos, cambios, [pasos[0], pasos[1], { ...pasos[2], texto: "Actualizado" }])
      .conflictos.get("pendiente")).toEqual({ texto: "Probar el audio", marcado: true });
  });
});
