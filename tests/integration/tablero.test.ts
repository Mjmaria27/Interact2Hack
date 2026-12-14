// Pruebas REALES del tablero contra Supabase (SPEC-05): estados, agrupación, prioridades y permisos.
// Requiere migraciones aplicadas y cuentas demo (npm run db:seed). Deja tareas de prueba (R17, R19).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { obtenerTablero, obtenerTarea, type TareaVista } from "@/server/tareas";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.DEMO_PASSWORD;
const configurado = Boolean(url && key && password);
const marca = `T05-${Date.now().toString(36)}`;

async function entrar(correo: string): Promise<SupabaseClient> {
  const c = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await c.auth.signInWithPassword({ email: correo, password: password! });
  if (error) throw new Error(`No se pudo iniciar sesión con ${correo}: ${error.message}`);
  return c;
}

describe.skipIf(!configurado)("Tablero: estados, prioridades y permisos (Supabase real)", () => {
  let ad: SupabaseClient, e1: SupabaseClient, e2: SupabaseClient, anon: SupabaseClient;
  let id1 = "", id2 = "";
  const ids: Record<string, string> = {};

  const min = (m: number) => new Date(Date.now() + m * 60000).toISOString();
  async function crear(nombre: string, venceMin: number, responsables: string[], pasos = ["a", "b"]) {
    const { data, error } = await ad.rpc("crear_tarea", {
      p_descripcion: `${marca} ${nombre}`,
      p_lugar: "Aula de pruebas",
      p_vence_en: min(venceMin),
      p_pasos: pasos,
      p_responsables: responsables,
    });
    if (error) throw error;
    ids[nombre] = data as string;
  }

  beforeAll(async () => {
    anon = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
    [ad, e1, e2] = await Promise.all([
      entrar("admin@interact2hack.test"),
      entrar("estudiante1@interact2hack.test"),
      entrar("estudiante2@interact2hack.test"),
    ]);
    id1 = (await ad.from("perfiles").select("id").eq("correo", "estudiante1@interact2hack.test").single()).data!.id;
    id2 = (await ad.from("perfiles").select("id").eq("correo", "estudiante2@interact2hack.test").single()).data!.id;

    await crear("vencida-con", -120, [id1]);
    await crear("vencida-sin", -60, []);
    await crear("porvencer-cerca", 10, [id1]);
    await crear("porvencer-lejos", 25, []);
    await crear("en-ejecucion", 180, [id2]);
    expect((await e2.rpc("abrir_tarea_estudiante", { p_tarea: ids["en-ejecucion"] })).error).toBeNull();
    await crear("sin-asignar", 240, []);
    // Terminada con hora límite ya pasada: R35 → «terminada» gana a «vencida».
    await crear("terminada", 180, [id1], ["x", "y"]);
    const tarea = ids["terminada"];
    const { data: pasos, error } = await e1.from("tarea_pasos").select("id, texto, orden").eq("tarea_id", tarea);
    if (error) throw error;
    const marcas = pasos.map(({ id, texto, orden }) => ({ pasoId: id, marcado: true, esperado: { texto, orden, marcadoEn: null } }));
    const guardado = await e1.rpc("guardar_avance_estudiante", { p_tarea: tarea, p_pasos: marcas });
    if (guardado.error) throw guardado.error;
    const token = (await ad.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: tarea })).data;
    if (!token) throw new Error("No se obtuvo el bloqueo de prueba");
    const plazo = await ad.rpc("actualizar_tarea_admin", {
      p_token: token,
      p_tarea: tarea, p_descripcion: `${marca} terminada`, p_lugar: "Aula de pruebas",
      p_vence_en: min(-30), p_pasos: pasos.map(({ id, texto }) => ({ id, texto })), p_responsables: [id1],
    });
    if (plazo.error) throw plazo.error;
    const conf = await e1.rpc("confirmar_tarea_estudiante", { p_tarea: tarea, p_pasos: [] });
    if (conf.error || conf.data?.estado !== "confirmada") throw new Error("No se pudo confirmar la tarea de prueba");
    // Avance parcial en «por vencer cerca» (1 de 2 pasos).
    const [p1] = (await e1.from("tarea_pasos").select("id, orden, texto").eq("tarea_id", ids["porvencer-cerca"])).data ?? [];
    const avance = await e1.rpc("guardar_avance_estudiante", {
      p_tarea: ids["porvencer-cerca"],
      p_pasos: [{ pasoId: p1.id, marcado: true, esperado: { texto: p1.texto, orden: p1.orden, marcadoEn: null } }],
    });
    if (avance.error) throw avance.error;
  });

  const propias = (ts: TareaVista[]) => ts.filter((t) => t.descripcion.startsWith(marca));
  const porNombre = (ts: TareaVista[], n: string) => ts.find((t) => t.id === ids[n]);

  it("el administrador ve todas y cada una tiene el estado de R35", async () => {
    const r = await obtenerTablero(ad);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const esperado: Record<string, string> = {
      "vencida-con": "vencida",
      "vencida-sin": "vencida", // sin responsables sigue «vencida» (R35, R39)
      "porvencer-cerca": "por_vencer",
      "porvencer-lejos": "por_vencer", // sin responsables sigue «por vencer»
      "en-ejecucion": "en_ejecucion", // con responsables, sin pasos marcados (R32)
      "sin-asignar": "sin_asignar",
      terminada: "terminada", // terminada gana a vencida
    };
    expect(propias(r.tareas)).toHaveLength(7);
    for (const [n, estado] of Object.entries(esperado)) expect(porNombre(r.tareas, n)?.estado, n).toBe(estado);
  });

  it("agrupa en el orden de R37 y ordena «por vencer» de más cercana a más lejana", async () => {
    const r = await obtenerTablero(ad);
    if (!r.ok) throw new Error("sin tablero");
    expect(r.grupos.map((g) => g.estado)).toEqual(["vencida", "por_vencer", "pendiente", "en_ejecucion", "sin_asignar", "terminada"]);
    const idsPV = r.grupos[1].tareas.filter((t) => t.descripcion.startsWith(marca)).map((t) => t.id);
    expect(idsPV).toEqual([ids["porvencer-cerca"], ids["porvencer-lejos"]]);
    for (const g of r.grupos) for (const t of g.tareas) expect(t.estado).toBe(g.estado);
  });

  it("muestra responsables, lugar y avance (R39)", async () => {
    const r = await obtenerTablero(ad);
    if (!r.ok) throw new Error("sin tablero");
    expect(porNombre(r.tareas, "vencida-con")?.responsables).toEqual(["Estudiante Demo 1"]);
    expect(porNombre(r.tareas, "vencida-sin")?.responsables).toEqual([]);
    expect(porNombre(r.tareas, "porvencer-cerca")).toMatchObject({ lugar: "Aula de pruebas", pasosMarcados: 1, pasosTotales: 2 });
    expect(porNombre(r.tareas, "terminada")).toMatchObject({ pasosMarcados: 2, pasosTotales: 2, terminadaPorNombre: "Estudiante Demo 1" });
  });

  it("R9: el estudiante solo ve sus tareas asignadas", async () => {
    const a = await obtenerTablero(e1);
    const b = await obtenerTablero(e2);
    if (!a.ok || !b.ok) throw new Error("sin tablero");
    expect(propias(a.tareas).map((t) => t.id).sort()).toEqual(
      [ids["vencida-con"], ids["porvencer-cerca"], ids["terminada"]].sort(),
    );
    expect(propias(b.tareas).map((t) => t.id)).toEqual([ids["en-ejecucion"]]);
  });

  it("sin sesión no se ve ninguna tarea", async () => {
    const r = await obtenerTablero(anon);
    expect(r.ok ? r.tareas.length : 0).toBe(0);
  });

  it("detalle: el administrador ve pasos y autoría; otro estudiante no la ve (RLS)", async () => {
    const d = await obtenerTarea(ad, ids["terminada"]);
    expect(d.ok && d.tarea.pasos.map((p) => p.marcado_por_nombre)).toEqual(["Estudiante Demo 1", "Estudiante Demo 1"]);
    const ajeno = await obtenerTarea(e2, ids["terminada"]);
    expect(ajeno.ok).toBe(false);
    if (!ajeno.ok) expect(ajeno.noEncontrada).toBe(true);
    const invalido = await obtenerTarea(ad, "no-es-un-uuid");
    expect(invalido.ok).toBe(false);
  });
});
