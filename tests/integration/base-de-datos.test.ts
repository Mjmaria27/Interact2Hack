// Pruebas REALES contra un proyecto Supabase con las migraciones aplicadas y las cuentas demo creadas
// (scripts/seed-demo.mjs). Se omiten si faltan variables. Usar un proyecto de pruebas: las tareas con
// actividad o terminadas no se pueden borrar (reglas R17 y R19), así que quedan como datos de prueba.
//   npm run test:integration   (con node --env-file=.env.local)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.DEMO_PASSWORD;
const configurado = Boolean(url && key && password);

const CORREOS = {
  superadmin: "superadmin@interact2hack.test",
  admin: "admin@interact2hack.test",
  admin2: "admin2@interact2hack.test",
  est1: "estudiante1@interact2hack.test",
  est2: "estudiante2@interact2hack.test",
};

type Resultado = { error: { message: string } | null; data?: unknown[] | null };
/** Una operación se considera rechazada si da error (trigger) o no afecta filas (RLS). */
const rechazada = (r: Resultado) => r.error !== null || !r.data || r.data.length === 0;
const sufijo = Date.now().toString(36);

async function entrar(correo: string): Promise<SupabaseClient> {
  const c = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await c.auth.signInWithPassword({ email: correo, password: password! });
  if (error) throw new Error(`No se pudo iniciar sesión con ${correo}: ${error.message}`);
  return c;
}

describe.skipIf(!configurado)("Supabase: autenticación, RLS e integridad", () => {
  let anon: SupabaseClient;
  let sa: SupabaseClient, ad: SupabaseClient, ad2: SupabaseClient, e1: SupabaseClient, e2: SupabaseClient;
  let id1 = "", id2 = "";

  async function perfilId(c: SupabaseClient, correo: string) {
    const { data, error } = await c.from("perfiles").select("id").eq("correo", correo).single();
    if (error) throw error;
    return data.id as string;
  }
  async function nuevaTarea(cliente: SupabaseClient, pasos: string[], responsables: string[] = []) {
    const { data, error } = await cliente.rpc("crear_tarea", {
      p_descripcion: `Prueba ${sufijo} ${Math.random().toString(36).slice(2, 7)}`,
      p_lugar: "Aula de pruebas",
      p_vence_en: new Date(Date.now() + 86400000).toISOString(),
      p_pasos: pasos,
      p_responsables: responsables,
    });
    if (error) throw error;
    return data as string;
  }
  async function pasosDe(c: SupabaseClient, tarea: string) {
    const { data } = await c.from("tarea_pasos").select("*").eq("tarea_id", tarea).order("orden");
    return (data ?? []) as { id: string; marcado_por: string | null }[];
  }
  const marcar = (c: SupabaseClient, paso: string, por: string) =>
    c.from("tarea_pasos").update({ marcado_por: por }).eq("id", paso).select();
  const desmarcar = (c: SupabaseClient, paso: string) =>
    c.from("tarea_pasos").update({ marcado_por: null }).eq("id", paso).select();

  beforeAll(async () => {
    anon = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
    [sa, ad, ad2, e1, e2] = await Promise.all([
      entrar(CORREOS.superadmin), entrar(CORREOS.admin), entrar(CORREOS.admin2),
      entrar(CORREOS.est1), entrar(CORREOS.est2),
    ]);
    id1 = await perfilId(ad, CORREOS.est1);
    id2 = await perfilId(ad, CORREOS.est2);
  });

  it("sin sesión no se lee ninguna tabla (anon)", async () => {
    for (const t of ["perfiles", "tareas", "tarea_pasos", "tarea_responsables"]) {
      const r = await anon.from(t).select("*");
      expect(r.error !== null || (r.data ?? []).length === 0).toBe(true);
    }
  });

  it("R9: el estudiante solo ve sus tareas y su propio perfil", async () => {
    const t1 = await nuevaTarea(ad, ["a"], [id1]);
    const t2 = await nuevaTarea(ad, ["a"], [id2]);
    const { data } = await e1.from("tareas").select("id");
    const ids = (data ?? []).map((x) => x.id);
    expect(ids).toContain(t1);
    expect(ids).not.toContain(t2);
    const { data: perfiles } = await e1.from("perfiles").select("correo");
    expect((perfiles ?? []).map((p) => p.correo)).toEqual([CORREOS.est1]);
  });

  it("R8: el administrador no crea cuentas de administrador; el estudiante no crea tareas", async () => {
    const r = await ad.from("perfiles").insert({ nombre: "X", correo: `x-${sufijo}@interact2hack.test`, rol: "administrador" });
    expect(r.error).not.toBeNull();
    const t = await e1.rpc("crear_tarea", {
      p_descripcion: "x", p_lugar: "x", p_vence_en: new Date().toISOString(), p_pasos: ["a"],
    });
    expect(t.error).not.toBeNull();
  });

  it("S-34 y S-23: exige al menos un paso; se permite crear sin responsables", async () => {
    const sinPasos = await ad.rpc("crear_tarea", {
      p_descripcion: "x", p_lugar: "x", p_vence_en: new Date().toISOString(), p_pasos: [],
    });
    expect(sinPasos.error).not.toBeNull();
    await expect(nuevaTarea(ad, ["a"], [])).resolves.toBeTruthy();
  });

  it("R17: se elimina una tarea sin responsables ni actividad; no una con responsables", async () => {
    const libre = await nuevaTarea(ad, ["a"]);
    const asignada = await nuevaTarea(ad, ["a"], [id1]);
    expect((await ad.from("tareas").delete().eq("id", asignada).select()).error).not.toBeNull();
    const ok = await ad.from("tareas").delete().eq("id", libre).select();
    expect(ok.error).toBeNull();
    expect(ok.data).toHaveLength(1);
  });

  it("D1/R17: tras marcar un paso, la tarea no se elimina aunque se retiren los responsables", async () => {
    const t = await nuevaTarea(ad, ["a", "b"], [id1]);
    const [p1] = await pasosDe(ad, t);
    const m = await marcar(e1, p1.id, id1);
    expect(m.error).toBeNull();
    expect(m.data).toHaveLength(1);
    const { data: tarea } = await ad.from("tareas").select("tiene_actividad").eq("id", t).single();
    expect(tarea?.tiene_actividad).toBe(true);
    await ad.from("tarea_responsables").delete().eq("tarea_id", t);
    expect((await ad.from("tareas").delete().eq("id", t).select()).error).not.toBeNull();
    // La actividad no se puede revertir directamente.
    expect((await ad.from("tareas").update({ tiene_actividad: false }).eq("id", t).select()).error).not.toBeNull();
  });

  it("R43, R47, R46: marcar y desmarcar solo según permisos", async () => {
    const t = await nuevaTarea(ad, ["a", "b"], [id1, id2]);
    const [p1, p2] = await pasosDe(ad, t);
    expect(rechazada(await marcar(ad, p1.id, id1))).toBe(true); // admin no marca (R47)
    expect(rechazada(await marcar(sa, p1.id, id1))).toBe(true); // super admin tampoco
    const otra = await nuevaTarea(ad, ["a"], [id2]);
    const [po] = await pasosDe(ad, otra);
    expect(rechazada(await marcar(e1, po.id, id1))).toBe(true); // no responsable (R43)
    expect(rechazada(await marcar(e2, p1.id, id2))).toBe(false);
    expect(rechazada(await desmarcar(e1, p1.id))).toBe(true); // no es su paso (R46)
    expect(rechazada(await marcar(e1, p2.id, id1))).toBe(false);
    expect(rechazada(await desmarcar(e1, p2.id))).toBe(false); // su propio paso
  });

  it("R23, R25, R47, R29, R19: confirmación y tarea terminada", async () => {
    const t = await nuevaTarea(ad, ["a", "b"], [id1, id2]);
    const [p1, p2] = await pasosDe(ad, t);
    const confirmar = (c: SupabaseClient) =>
      c.from("tareas").update({ terminada_en: new Date().toISOString(), observaciones: "listo" }).eq("id", t).select();
    expect(rechazada(await confirmar(e1))).toBe(true); // pasos sin marcar
    await marcar(e1, p1.id, id1);
    await marcar(e2, p2.id, id2);
    expect(rechazada(await confirmar(ad))).toBe(true); // administrador no confirma (R47)
    const ok = await confirmar(e1);
    expect(ok.error).toBeNull();
    expect(ok.data).toHaveLength(1);
    const { data } = await ad.from("tareas").select("terminada_por").eq("id", t).single();
    expect(data?.terminada_por).toBe(id1);
    // Terminada: no se edita ni se elimina, ni siquiera por el administrador.
    expect(rechazada(await desmarcar(e1, p1.id))).toBe(true);
    expect(rechazada(await ad.from("tareas").update({ lugar: "otro" }).eq("id", t).select())).toBe(true);
    expect((await ad.from("tareas").delete().eq("id", t).select()).error).not.toBeNull();
  });

  it("R18: dos administradores no editan la misma tarea a la vez", async () => {
    const t = await nuevaTarea(ad, ["a"]);
    expect((await ad.rpc("adquirir_bloqueo_tarea", { p_tarea: t })).data).toBe(true);
    expect((await ad2.rpc("adquirir_bloqueo_tarea", { p_tarea: t })).data).toBe(false);
    expect(rechazada(await ad2.from("tareas").update({ lugar: "B" }).eq("id", t).select())).toBe(true);
    expect(rechazada(await ad.from("tareas").update({ lugar: "A" }).eq("id", t).select())).toBe(false);
    await ad.rpc("liberar_bloqueo_tarea", { p_tarea: t });
    expect((await ad2.rpc("adquirir_bloqueo_tarea", { p_tarea: t })).data).toBe(true);
  });

  it("R44: no se degrada ni da de baja al único super admin", async () => {
    const { data } = await sa.from("perfiles").select("id").eq("rol", "super_admin").is("eliminado_en", null);
    if ((data ?? []).length !== 1) return; // con varios super admins la prueba dañaría datos
    const yo = data![0].id;
    expect((await sa.from("perfiles").update({ rol: "administrador" }).eq("id", yo).select()).error).not.toBeNull();
    expect((await sa.from("perfiles").update({ eliminado_en: new Date().toISOString() }).eq("id", yo).select()).error).not.toBeNull();
    expect((await sa.from("perfiles").delete().eq("id", yo).select()).error).not.toBeNull();
  });
});
