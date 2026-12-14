// Pruebas REALES de SPEC-06 contra Supabase: crear, asignar, editar, reasignar y eliminar tareas con la sesión
// del usuario (sin service_role). Requiere migraciones y cuentas demo. Borra las tareas que ella misma crea cuando
// la regla R17 lo permite; las que quedan con responsables, actividad o terminadas son datos de prueba.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { DatosTarea } from "@/domain/tarea-form";
import { obtenerTablero, obtenerTarea } from "@/server/tareas";
import { actualizarTarea, crearTarea, eliminarTarea, listarEstudiantes } from "@/server/tareas-escritura";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.DEMO_PASSWORD;
const configurado = Boolean(url && key && password);
const marca = `T06-${Date.now().toString(36)}`;

async function entrar(correo: string): Promise<SupabaseClient> {
  const c = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await c.auth.signInWithPassword({ email: correo, password: password! });
  if (error) throw new Error(`No se pudo iniciar sesión con ${correo}: ${error.message}`);
  return c;
}
const en = (min: number) => new Date(Date.now() + min * 60000).toISOString();

describe.skipIf(!configurado)("Gestión de tareas: crear, asignar, editar y eliminar (Supabase real)", () => {
  let ad: SupabaseClient, ad2: SupabaseClient, e1: SupabaseClient;
  let id1 = "", id2 = "";
  const aBorrar: string[] = [];

  const datos = (nombre: string, extra: Partial<DatosTarea> = {}): DatosTarea => ({
    descripcion: `${marca} ${nombre}`,
    lugar: "Aula de pruebas",
    venceEn: en(240),
    pasos: [{ texto: "Paso uno" }, { texto: "Paso dos" }],
    responsables: [],
    ...extra,
  });
  async function crear(nombre: string, extra: Partial<DatosTarea> = {}) {
    const r = await crearTarea(ad, datos(nombre, extra));
    if (!r.ok) throw new Error(r.mensaje);
    return r.datos.id;
  }
  async function editar(cliente: SupabaseClient, id: string, d: DatosTarea) {
    const bloqueo = await cliente.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: id });
    expect(bloqueo.data).toEqual(expect.any(String));
    return actualizarTarea(cliente, id, d, bloqueo.data);
  }

  beforeAll(async () => {
    [ad, ad2, e1] = await Promise.all([
      entrar("admin@interact2hack.test"),
      entrar("admin2@interact2hack.test"),
      entrar("estudiante1@interact2hack.test"),
    ]);
    const est = await listarEstudiantes(ad);
    id1 = est.find((s) => s.nombre === "Estudiante Demo 1")!.id;
    id2 = est.find((s) => s.nombre === "Estudiante Demo 2")!.id;
  });

  it("lista solo estudiantes activos para asignar (R20)", async () => {
    const est = await listarEstudiantes(ad);
    expect(est.map((s) => s.nombre)).toEqual(expect.arrayContaining(["Estudiante Demo 1", "Estudiante Demo 2"]));
    expect(est.some((s) => /admin/i.test(s.nombre))).toBe(false);
  });

  it("crea una tarea con responsables y checklist; aparece en el tablero con el estado correcto y el estudiante la ve (R9)", async () => {
    const id = await crear("con responsables", { indicacionesAdmin: "Acceso norte", responsables: [id1, id2], pasos: [{ texto: "a" }, { texto: "b" }, { texto: "c" }] });
    const r = await obtenerTablero(ad);
    if (!r.ok) throw new Error("sin tablero");
    const t = r.tareas.find((x) => x.id === id)!;
    expect(t).toMatchObject({
      estado: "en_ejecucion", lugar: "Aula de pruebas", pasosTotales: 3, pasosMarcados: 0,
      indicacionesAdmin: "Acceso norte", observaciones: null,
    });
    expect(t.responsables).toEqual(["Estudiante Demo 1", "Estudiante Demo 2"]);
    const vistaEst = await obtenerTablero(e1);
    expect(vistaEst.ok && vistaEst.tareas.some((x) => x.id === id)).toBe(true);
  });

  it("crea sin responsables («sin asignar», S-23) y con vencimiento pasado («vencida», A-06 abierto)", async () => {
    const libre = await crear("sin responsables");
    aBorrar.push(libre);
    const pasada = await crear("vencida", { venceEn: en(-90) });
    aBorrar.push(pasada);
    const r = await obtenerTablero(ad);
    if (!r.ok) throw new Error("sin tablero");
    expect(r.tareas.find((x) => x.id === libre)?.estado).toBe("sin_asignar");
    expect(r.tareas.find((x) => x.id === pasada)?.estado).toBe("vencida");
  });

  it("permisos: un estudiante no crea, edita ni elimina tareas", async () => {
    const c = await crearTarea(e1, datos("intruso"));
    expect(c.ok).toBe(false);
    const id = await crear("ajena");
    aBorrar.push(id);
    const ed = await actualizarTarea(e1, id, datos("editada por estudiante"), null);
    expect(ed.ok).toBe(false);
    const del = await eliminarTarea(e1, id);
    expect(del.ok).toBe(false);
    const sigue = await obtenerTarea(ad, id);
    expect(sigue.ok && sigue.tarea.descripcion).toBe(`${marca} ajena`);
  });

  it("la base de datos exige al menos un paso (S-34)", async () => {
    const r = await crearTarea(ad, datos("sin pasos", { pasos: [] }));
    expect(r.ok).toBe(false);
  });

  it("edita datos y checklist, y reasigna responsables (R22); libera el bloqueo al terminar", async () => {
    const id = await crear("editable", { responsables: [id1] });
    const antes = await obtenerTarea(ad, id);
    if (!antes.ok) throw new Error("sin tarea");
    const [p1, p2] = antes.tarea.pasos;
    const r = await editar(ad, id, {
      descripcion: `${marca} editable (editada)`,
      lugar: "Auditorio",
      venceEn: en(300),
      pasos: [{ id: p1.id, texto: "Paso uno corregido" }, { texto: "Paso nuevo" }], // se quita p2, se añade uno
      responsables: [id2], // reasigna: sale 1, entra 2
    });
    expect(r.ok).toBe(true);
    const d = await obtenerTarea(ad, id);
    if (!d.ok) throw new Error("sin detalle");
    expect(d.tarea).toMatchObject({ descripcion: `${marca} editable (editada)`, lugar: "Auditorio", responsables: ["Estudiante Demo 2"] });
    expect(d.tarea.pasos.map((p) => p.texto)).toEqual(["Paso uno corregido", "Paso nuevo"]);
    expect(d.tarea.pasos.some((p) => p.id === p2.id)).toBe(false);
    // el bloqueo se liberó: otro administrador puede editar enseguida
    const otra = await editar(ad2, id, { ...datos("x"), descripcion: `${marca} editable (por admin2)`, responsables: [id2] });
    expect(otra.ok).toBe(true);
  });

  it("R18: con el bloqueo de otro administrador no se puede guardar", async () => {
    const id = await crear("bloqueada");
    aBorrar.push(id);
    const tomado = await ad.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: id });
    expect(tomado.data).toEqual(expect.any(String));
    const r = await actualizarTarea(ad2, id, datos("intento de admin2"), tomado.data);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.codigo).toBe("bloqueo_perdido");
    await ad.rpc("gestionar_bloqueo_tarea", { p_tarea: id, p_operacion: "liberar", p_token: tomado.data });
    expect((await editar(ad2, id, datos("ahora sí"))).ok).toBe(true);
  });

  it("los pasos ya marcados no se modifican ni se quitan (R46); la actividad impide eliminar (R17, D1)", async () => {
    const id = await crear("con actividad", { responsables: [id1] });
    const antes = await obtenerTarea(ad, id);
    if (!antes.ok) throw new Error("sin tarea");
    const [p1, p2] = antes.tarea.pasos;
    const m = await e1.rpc("guardar_avance_estudiante", {
      p_tarea: id, p_pasos: [{ pasoId: p1.id, marcado: true, esperado: { texto: p1.texto, orden: p1.orden, marcadoEn: null } }],
    });
    expect(m.error).toBeNull();
    const r = await editar(ad, id, {
      ...datos("con actividad"),
      descripcion: `${marca} con actividad`,
      pasos: [{ id: p2.id, texto: "Solo el segundo" }], // intenta quitar el marcado y editar el otro
      responsables: [id1],
    });
    expect(r.ok).toBe(true);
    const d = await obtenerTarea(ad, id);
    if (!d.ok) throw new Error("sin detalle");
    expect(d.tarea.pasos.find((p) => p.id === p1.id)?.texto).toBe("Paso uno"); // intacto
    expect(d.tarea.pasos.find((p) => p.id === p2.id)?.texto).toBe("Solo el segundo");
    // con responsables no se elimina
    const conResp = await eliminarTarea(ad, id);
    expect(conResp.ok).toBe(false);
    // retirados los responsables, la actividad registrada sigue protegiéndola
    const sinResp = await editar(ad, id, { ...datos("con actividad"), descripcion: `${marca} con actividad`, pasos: [{ id: p1.id, texto: "x" }, { id: p2.id, texto: "Solo el segundo" }], responsables: [] });
    expect(sinResp.ok).toBe(true);
    const tras = await eliminarTarea(ad, id);
    expect(tras.ok).toBe(false);
    expect(tras.ok === false && tras.mensaje).toMatch(/actividad registrada/);
  });

  it("R17: elimina una tarea sin responsables ni actividad; no una con responsables", async () => {
    const libre = await crear("para eliminar");
    const asignada = await crear("asignada", { responsables: [id1] });
    const mal = await eliminarTarea(ad, asignada);
    expect(mal.ok).toBe(false);
    expect(mal.ok === false && mal.mensaje).toMatch(/responsables/);
    const bien = await eliminarTarea(ad, libre);
    expect(bien.ok).toBe(true);
    const r = await obtenerTarea(ad, libre);
    expect(r.ok).toBe(false);
    // y desaparece del tablero
    const t = await obtenerTablero(ad);
    expect(t.ok && t.tareas.some((x) => x.id === libre)).toBe(false);
  });

  it("R19/R29: una tarea terminada no se edita ni se elimina", async () => {
    const id = await crear("terminada", { responsables: [id1], pasos: [{ texto: "x" }] });
    const det = await obtenerTarea(ad, id);
    if (!det.ok) throw new Error("sin tarea");
    const p = det.tarea.pasos[0];
    const conf = await e1.rpc("confirmar_tarea_estudiante", {
      p_tarea: id, p_pasos: [{ pasoId: p.id, marcado: true, esperado: { texto: p.texto, orden: p.orden, marcadoEn: null } }],
    });
    expect(conf.data?.estado).toBe("confirmada");
    const ed = await actualizarTarea(ad, id, datos("tarde"), null);
    expect(ed.ok === false && ed.codigo).toBe("terminada");
    expect((await eliminarTarea(ad, id)).ok).toBe(false);
  });

  it("limpieza: elimina las tareas de prueba que lo permiten", async () => {
    for (const id of aBorrar) {
      const r = await eliminarTarea(ad, id);
      expect(r.ok, id).toBe(true);
    }
  });
});
