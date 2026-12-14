import { describe, expect, it } from "vitest";
import {
  puedeConfirmarTarea,
  puedeDesmarcarPaso,
  puedeEliminarTarea,
  puedeGestionarCuenta,
  puedeMarcarPaso,
  puedeRetirarSuperAdmin,
  rutaInicial,
} from "@/domain/permisos";

describe("R8 · gestión de cuentas", () => {
  it("el super admin gestiona cualquier cuenta", () => {
    expect(puedeGestionarCuenta("super_admin", "super_admin")).toBe(true);
    expect(puedeGestionarCuenta("super_admin", "administrador")).toBe(true);
    expect(puedeGestionarCuenta("super_admin", "estudiante")).toBe(true);
  });
  it("el administrador solo gestiona estudiantes", () => {
    expect(puedeGestionarCuenta("administrador", "estudiante")).toBe(true);
    expect(puedeGestionarCuenta("administrador", "administrador")).toBe(false);
    expect(puedeGestionarCuenta("administrador", "super_admin")).toBe(false);
  });
  it("el estudiante no gestiona cuentas", () => {
    expect(puedeGestionarCuenta("estudiante", "estudiante")).toBe(false);
  });
});

describe("R44 · último super admin", () => {
  it("solo se retira si queda otro", () => {
    expect(puedeRetirarSuperAdmin(0)).toBe(false);
    expect(puedeRetirarSuperAdmin(1)).toBe(true);
  });
});

describe("R17 y R19 · eliminación de tareas", () => {
  const base = { terminada: false, responsables: 0, tieneActividad: false, iniciadaEn: null, observaciones: null, pasosMarcados: 0 };
  it("se elimina una tarea sin responsables, sin actividad y no terminada", () => {
    expect(puedeEliminarTarea(base)).toBe(true);
    expect(puedeEliminarTarea({ ...base, iniciadaEn: "2026-12-14T15:00:00Z" })).toBe(false);
    expect(puedeEliminarTarea({ ...base, observaciones: "Avance" })).toBe(false);
    expect(puedeEliminarTarea({ ...base, pasosMarcados: 1 })).toBe(false);
  });
  it("no se elimina con responsables", () => {
    expect(puedeEliminarTarea({ ...base, responsables: 1 })).toBe(false);
  });
  it("no se elimina con actividad registrada, aunque no haya responsables", () => {
    expect(puedeEliminarTarea({ ...base, tieneActividad: true })).toBe(false);
  });
  it("no se elimina una tarea terminada", () => {
    expect(puedeEliminarTarea({ ...base, terminada: true })).toBe(false);
  });
});

describe("R43, R46, R47 · pasos", () => {
  const ok = { rol: "estudiante" as const, esResponsable: true, terminada: false };
  it("marca un estudiante responsable en una tarea no terminada", () => {
    expect(puedeMarcarPaso(ok)).toBe(true);
  });
  it("no marca quien no es responsable", () => {
    expect(puedeMarcarPaso({ ...ok, esResponsable: false })).toBe(false);
  });
  it("no marca un administrador ni el super admin (R47)", () => {
    expect(puedeMarcarPaso({ ...ok, rol: "administrador" })).toBe(false);
    expect(puedeMarcarPaso({ ...ok, rol: "super_admin" })).toBe(false);
  });
  it("no marca en una tarea terminada (R29)", () => {
    expect(puedeMarcarPaso({ ...ok, terminada: true })).toBe(false);
  });
  it("solo desmarca sus propios pasos", () => {
    expect(puedeDesmarcarPaso({ ...ok, marcadoPor: "a", perfilId: "a" })).toBe(true);
    expect(puedeDesmarcarPaso({ ...ok, marcadoPor: "b", perfilId: "a" })).toBe(false);
    expect(puedeDesmarcarPaso({ ...ok, marcadoPor: null, perfilId: "a" })).toBe(false);
  });
});

describe("R23, R25 · confirmación", () => {
  const ok = { rol: "estudiante" as const, esResponsable: true, terminada: false };
  it("exige todos los pasos marcados", () => {
    expect(puedeConfirmarTarea({ ...ok, pasosTotales: 3, pasosMarcados: 3 })).toBe(true);
    expect(puedeConfirmarTarea({ ...ok, pasosTotales: 3, pasosMarcados: 2 })).toBe(false);
  });
  it("no confirma sin pasos", () => {
    expect(puedeConfirmarTarea({ ...ok, pasosTotales: 0, pasosMarcados: 0 })).toBe(false);
  });
  it("no confirma un administrador (R47) ni un no responsable", () => {
    expect(puedeConfirmarTarea({ ...ok, rol: "administrador", pasosTotales: 1, pasosMarcados: 1 })).toBe(false);
    expect(puedeConfirmarTarea({ ...ok, esResponsable: false, pasosTotales: 1, pasosMarcados: 1 })).toBe(false);
  });
});

describe("rutaInicial", () => {
  it("lleva a cada perfil a su área", () => {
    expect(rutaInicial("estudiante")).toBe("/estudiante");
    expect(rutaInicial("administrador")).toBe("/admin");
    expect(rutaInicial("super_admin")).toBe("/admin");
  });
});
