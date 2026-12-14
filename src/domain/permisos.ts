// Reglas de permisos del PRD v0.4 como funciones puras. Reflejan lo que la base de datos
// aplica de forma definitiva (RLS y triggers): sirven para decidir qué mostrar y para pruebas.
import type { Rol } from "./tipos";

/** R8: el super admin gestiona todas las cuentas; el administrador solo estudiantes. */
export function puedeGestionarCuenta(actor: Rol, objetivo: Rol): boolean {
  if (actor === "super_admin") return true;
  return actor === "administrador" && objetivo === "estudiante";
}

/** R44: no se elimina ni degrada al último super admin activo. */
export function puedeRetirarSuperAdmin(otrosSuperAdminsActivos: number): boolean {
  return otrosSuperAdminsActivos > 0;
}

/** R17 y R19: solo se elimina una tarea sin responsables, sin actividad registrada y no terminada. */
export function puedeEliminarTarea(t: {
  terminada: boolean;
  responsables: number;
  tieneActividad: boolean;
  iniciadaEn: string | null;
  observaciones: string | null;
  pasosMarcados: number;
}): boolean {
  return !t.terminada && t.responsables === 0 && !t.tieneActividad
    && t.iniciadaEn === null && t.observaciones === null && t.pasosMarcados === 0;
}

/** R43, R47, R29: solo un estudiante responsable marca pasos de una tarea no terminada. */
export function puedeMarcarPaso(a: { rol: Rol; esResponsable: boolean; terminada: boolean }): boolean {
  return a.rol === "estudiante" && a.esResponsable && !a.terminada;
}

/** R46: cada estudiante solo desmarca los pasos que marcó él mismo. */
export function puedeDesmarcarPaso(a: {
  rol: Rol;
  esResponsable: boolean;
  terminada: boolean;
  marcadoPor: string | null;
  perfilId: string;
}): boolean {
  return puedeMarcarPaso(a) && a.marcadoPor === a.perfilId;
}

/** R23, R25, R26, R47: confirma un responsable estudiante y solo con todos los pasos marcados. */
export function puedeConfirmarTarea(a: {
  rol: Rol;
  esResponsable: boolean;
  terminada: boolean;
  pasosTotales: number;
  pasosMarcados: number;
}): boolean {
  return puedeMarcarPaso(a) && a.pasosTotales > 0 && a.pasosMarcados === a.pasosTotales;
}

/** Página de inicio provisional por perfil (la definitiva llega con SPEC-05 y SPEC-07). */
export function rutaInicial(rol: Rol): string {
  return rol === "estudiante" ? "/estudiante" : "/admin";
}
