import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { CambioPaso } from "@/domain/ejecucion-tarea";
import { fetchSupabaseLocal, origenSupabaseLocal } from "./solo-loopback";

const habilitadas = process.env.SPEC08_TEST_AISLADO === "1";
const url = habilitadas ? origenSupabaseLocal(process.env.SPEC08_TEST_SUPABASE_URL) : undefined;
const clave = process.env.SPEC08_TEST_SUPABASE_PUBLISHABLE_KEY;
const contrasena = process.env.SPEC08_TEST_DEMO_PASSWORD;
const correoAjeno = process.env.SPEC08_TEST_ESTUDIANTE_AJENO;
const tareaHistorica = process.env.SPEC08_TEST_TAREA_HISTORICA_ID;

type Operacion = "guardar_avance_estudiante" | "confirmar_tarea_estudiante";
type Paso = {
  id: string;
  texto: string;
  orden: number;
  marcado_por: string | null;
  marcado_en: string | null;
  marcado_por_nombre: string | null;
};

function cliente() {
  if (!url || !clave?.startsWith("sb_publishable_") || !contrasena || !correoAjeno) {
    throw new Error("Configura la URL aislada, la clave publicable, la contraseña demo y el correo del estudiante ajeno.");
  }
  return createClient(url, clave, {
    global: { fetch: fetchSupabaseLocal(url) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function entrar(correo: string) {
  const supabase = cliente();
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena! });
  if (error) throw error;
  return supabase;
}

async function perfil(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("perfiles").select("id, auth_id, nombre, rol").single();
  if (error) throw error;
  return data;
}

function cambio(paso: Paso, marcado: boolean): CambioPaso {
  return {
    pasoId: paso.id,
    marcado,
    esperado: { texto: paso.texto, orden: paso.orden, marcadoEn: paso.marcado_en },
  };
}

async function ejecutar(
  supabase: SupabaseClient,
  tarea: string,
  operacion: Operacion,
  pasos: CambioPaso[] = [],
  observaciones?: { esperado: string | null; valor: string | null },
) {
  return supabase.rpc(operacion, {
    p_tarea: tarea,
    p_pasos: pasos,
    ...(observaciones && { p_observaciones: observaciones }),
  });
}

async function enPar(...operaciones: Array<() => PromiseLike<Awaited<ReturnType<typeof ejecutar>>>>) {
  const intentos = await Promise.all(operaciones.map((operacion) => operacion()));
  // Solo 55P03 confirma que no se obtuvo el bloqueo. No se reintentan
  // errores ambiguos de red. La otra llamada ya terminó antes de reenviar.
  for (const [indice, intento] of intentos.entries()) {
    if (intento.error?.code === "55P03") intentos[indice] = await operaciones[indice]();
  }
  return intentos;
}

describe.skipIf(!habilitadas)("SPEC-08: identidad, concurrencia y persistencia", () => {
  let admin: SupabaseClient;
  let admin2: SupabaseClient;
  let superadmin: SupabaseClient;
  let estudiante1: SupabaseClient;
  let estudiante2: SupabaseClient;
  let ajeno: SupabaseClient;
  let anon: SupabaseClient;
  let responsable1: Awaited<ReturnType<typeof perfil>>;
  let responsable2: Awaited<ReturnType<typeof perfil>>;

  beforeAll(async () => {
    anon = cliente();
    [admin, admin2, superadmin, estudiante1, estudiante2, ajeno] = await Promise.all([
      entrar("admin@interact2hack.test"),
      entrar("admin2@interact2hack.test"),
      entrar("superadmin@interact2hack.test"),
      entrar("estudiante1@interact2hack.test"),
      entrar("estudiante2@interact2hack.test"),
      entrar(correoAjeno!),
    ]);
    [responsable1, responsable2] = await Promise.all([perfil(estudiante1), perfil(estudiante2)]);
    const externo = await perfil(ajeno);
    expect([responsable1.rol, responsable2.rol, externo.rol]).toEqual(Array(3).fill("estudiante"));
    expect(new Set([responsable1.id, responsable2.id, externo.id]).size).toBe(3);
    const roles = await Promise.all([admin, superadmin].map(async (sesion) => {
      const { data, error } = await sesion.auth.getUser();
      expect(error).toBeNull();
      const propio = await sesion.from("perfiles").select("rol").eq("auth_id", data.user!.id).single();
      expect(propio.error).toBeNull();
      return propio.data?.rol;
    }));
    expect(roles).toEqual(["administrador", "super_admin"]);
  });

  async function nuevaTarea(pasos = ["Uno", "Dos"], vencida = false) {
    const alta = await admin.rpc("crear_tarea", {
      p_descripcion: `SPEC-08 ${crypto.randomUUID()}`,
      p_lugar: "Aula de pruebas",
      p_vence_en: new Date(Date.now() + (vencida ? -3_600_000 : 3_600_000)).toISOString(),
      p_pasos: pasos,
      p_responsables: [responsable1.id, responsable2.id],
    });
    expect(alta.error).toBeNull();
    expect(alta.data).toBeTruthy();
    return alta.data as string;
  }

  async function leerTarea(tarea: string) {
    const resultado = await admin.from("tareas")
      .select("descripcion, lugar, vence_en, iniciada_en, tiene_actividad, observaciones, terminada_en, terminada_por")
      .eq("id", tarea).single();
    expect(resultado.error).toBeNull();
    return resultado.data!;
  }

  async function leerPasos(tarea: string): Promise<Paso[]> {
    const resultado = await admin.from("tarea_pasos")
      .select("id, orden, texto, marcado_por, marcado_en, marcado_por_nombre")
      .eq("tarea_id", tarea).order("orden");
    expect(resultado.error).toBeNull();
    return resultado.data!;
  }

  async function estado(tarea: string) {
    const asignaciones = await admin.from("tarea_responsables")
      .select("estudiante_id").eq("tarea_id", tarea).order("estudiante_id");
    expect(asignaciones.error).toBeNull();
    return { tarea: await leerTarea(tarea), pasos: await leerPasos(tarea), asignaciones: asignaciones.data };
  }

  type Estado = Awaited<ReturnType<typeof estado>>;
  function edicion(tarea: string, base: Estado) {
    return {
      p_tarea: tarea,
      p_descripcion: base.tarea.descripcion,
      p_lugar: base.tarea.lugar,
      p_vence_en: base.tarea.vence_en,
      p_pasos: base.pasos.map(({ id, texto }) => ({ id, texto })),
      p_responsables: base.asignaciones!.map(({ estudiante_id }) => estudiante_id),
    };
  }

  async function avisos(cliente: SupabaseClient, tarea: string) {
    const res = await cliente.from("avisos_asignacion").select("id, estudiante_id, leido_en, tareas(descripcion)").eq("tarea_id", tarea);
    expect(res.error).toBeNull();
    return res.data!;
  }

  async function retirarTodos(id: string) {
    const base = await estado(id);
    const bloqueo = await admin.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: id });
    const retiro = await admin.rpc("actualizar_tarea_admin", {
      ...edicion(id, base), p_token: bloqueo.data, p_responsables: [],
    });
    expect(retiro.error).toBeNull();
  }

  it("R17: retirar asignaciones revoca solo sus avisos y dos borrados no pueden tener éxito", async () => {
    const id = await nuevaTarea();
    const otra = await nuevaTarea();
    const borrar = (sesion: SupabaseClient) => sesion.from("tareas").delete().eq("id", id).select("id");
    expect((await borrar(estudiante1)).data).toEqual([]);
    expect((await borrar(admin)).error?.message).toContain("R17");
    await retirarTodos(id);
    const bloqueo = await admin2.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: id });
    expect((await borrar(admin)).error?.message).toContain("R18");
    await admin2.rpc("gestionar_bloqueo_tarea", { p_operacion: "liberar", p_tarea: id, p_token: bloqueo.data });
    const respuestas = await Promise.all([borrar(admin), borrar(superadmin)]);
    expect(respuestas.flatMap(r => r.data)).toEqual([{ id }]);
    for (const c of [estudiante1, estudiante2]) {
      expect(await avisos(c, id)).toHaveLength(0);
      expect(await avisos(c, otra)).toHaveLength(1);
    }
  });

  it.each(["apertura", "observaciones"])("R17 conserva %s sin marcas ni responsables", async (tipo) => {
    const id = await nuevaTarea();
    const escritura = tipo === "apertura"
      ? await estudiante1.rpc("abrir_tarea_estudiante", { p_tarea: id })
      : await ejecutar(estudiante1, id, "guardar_avance_estudiante", [], { esperado: null, valor: "Avance" });
    expect(escritura.error).toBeNull();
    await retirarTodos(id);
    const antes = await estado(id);
    expect(antes.tarea.tiene_actividad).toBe(false);
    expect(antes.asignaciones).toEqual([]);
    const borrado = await admin.from("tareas").delete().eq("id", id);
    expect(borrado.error?.message).toContain("R17");
    expect(await estado(id)).toEqual(antes);
  });

  it("entrega una notificación privada por responsable y separa lectura e inicio", async () => {
    const id = await nuevaTarea();
    const propios = await avisos(estudiante1, id);
    expect(propios).toHaveLength(1);
    expect(propios[0]).toMatchObject({ estudiante_id: responsable1.id, leido_en: null });
    const aviso = propios[0].id;
    for (const cliente of [admin, superadmin, ajeno, estudiante2]) {
      expect((await avisos(cliente, id)).some(a => a.id === aviso)).toBe(false);
      expect((await cliente.rpc("leer_aviso", { p_aviso: aviso })).data).toBe(false);
    }
    for (const cliente of [anon, admin, ajeno]) {
      expect((await cliente.rpc("abrir_tarea_estudiante", { p_tarea: id })).error).toBeTruthy();
    }
    expect((await estudiante1.from("avisos_asignacion").update({ leido_en: null }).eq("id", aviso)).error).toBeTruthy();
    expect((await estudiante1.rpc("leer_aviso", { p_aviso: aviso })).data).toBe(true);
    const nuevaSesion = await entrar("estudiante1@interact2hack.test");
    expect((await avisos(nuevaSesion, id))[0].leido_en).toBeTruthy();
    expect((await avisos(estudiante2, id))[0].leido_en).toBeNull();
    expect((await leerTarea(id)).iniciada_en).toBeNull();
  });

  it("serializa aperturas simultáneas y conserva el inicio al vencer y confirmar", async () => {
    const id = await nuevaTarea(["Paso"]);
    const abrir = (c: SupabaseClient) => c.rpc("abrir_tarea_estudiante", { p_tarea: id });
    const resultados = await Promise.all([abrir(estudiante1), abrir(estudiante2), abrir(estudiante1)]);
    const inicio = resultados[0].data;
    expect(inicio).toBeTruthy();
    for (const r of resultados) expect(r.data).toBe(inicio);
    const autor = async () => (await admin.from("tareas").select("iniciada_por").eq("id", id).single()).data?.iniciada_por;
    const primero = await autor();
    expect([responsable1.id, responsable2.id]).toContain(primero);
    const base = await estado(id);
    expect(base.tarea.iniciada_en).toBe(inicio);
    expect(base.pasos[0].marcado_en).toBeNull();
    const token = (await admin.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: id })).data;
    expect((await admin.rpc("actualizar_tarea_admin", {
      ...edicion(id, base), p_token: token, p_vence_en: new Date(Date.now() - 1000).toISOString(),
    })).error).toBeNull();
    for (const c of [estudiante1, estudiante2]) {
      const lista = await avisos(c, id);
      expect(lista).toHaveLength(1);
      expect(lista[0].leido_en).toBeTruthy();
    }
    expect((await ejecutar(estudiante2, id, "guardar_avance_estudiante", [cambio(base.pasos[0], true)])).error).toBeNull();
    expect((await ejecutar(estudiante1, id, "confirmar_tarea_estudiante")).data?.estado).toBe("confirmada");
    expect((await abrir(estudiante2)).data).toBe(inicio);
    expect(await autor()).toBe(primero);
  });

  it("consultar una tarea vencida no habilita su inicio", async () => {
    const id = await nuevaTarea(["Paso"], true);
    const apertura = await estudiante1.rpc("abrir_tarea_estudiante", { p_tarea: id });
    expect(apertura.error).toBeNull();
    expect((await leerTarea(id)).iniciada_en).toBeNull();
    expect((await avisos(estudiante1, id))[0].leido_en).toBeTruthy();
    expect((await ejecutar(estudiante1, id, "guardar_avance_estudiante", [cambio((await leerPasos(id))[0], true)])).error).toBeTruthy();
  });

  it("protege el vínculo de Auth y permite crear un perfil sin vincular", async () => {
    for (const sesion of [admin, superadmin]) {
      const modificacion = await sesion.from("perfiles").update({ auth_id: null })
        .eq("id", responsable1.id).select("id");
      expect(modificacion.error?.code).toBe("42501");
    }
    expect((await perfil(estudiante1)).auth_id).toBe(responsable1.auth_id);

    const alta = await admin.from("perfiles").insert({
      nombre: "Perfil de prueba",
      correo: `spec08-${crypto.randomUUID()}@interact2hack.test`,
      rol: "estudiante",
    }).select("auth_id").single();
    expect(alta.error).toBeNull();
    expect(alta.data?.auth_id).toBeNull();
  });

  it("rechaza guardar y confirmar con sesión ajena, administrativa o anónima", async () => {
    const tarea = await nuevaTarea(["Uno"]);
    const inicial = await estado(tarea);
    const pasos = [cambio(inicial.pasos[0], true)];

    for (const operacion of ["guardar_avance_estudiante", "confirmar_tarea_estudiante"] as const) {
      for (const sesion of [ajeno, admin, superadmin]) {
        const respuesta = await ejecutar(sesion, tarea, operacion, pasos);
        expect(respuesta.error?.code).toBe("P0801");
      }
      const respuestaAnonima = await ejecutar(anon, tarea, operacion, pasos);
      // Según la versión de PostgREST, una función sin privilegio puede no aparecer en el esquema de anon.
      expect(["42501", "PGRST202"]).toContain(respuestaAnonima.error?.code);
    }
    expect(await estado(tarea)).toEqual(inicial);
  });

  it("rechaza escrituras directas de autoría, inicio, observaciones y cierre", async () => {
    const tarea = await nuevaTarea(["Uno"]);
    const inicial = await estado(tarea);
    for (const sesion of [estudiante1, admin, superadmin]) {
      const marca = await sesion.from("tarea_pasos").update({ marcado_por: responsable1.id })
        .eq("id", inicial.pasos[0].id).select("id");
      expect(marca.error?.code).toBe("42501");
      for (const campo of [
        { iniciada_en: new Date().toISOString() },
        { observaciones: "Escritura directa" },
        { terminada_en: new Date().toISOString(), terminada_por: responsable1.id },
      ]) {
        const escritura = await sesion.from("tareas").update(campo).eq("id", tarea).select("id");
        expect(escritura.error?.code).toBe("42501");
      }
    }
    expect(await estado(tarea)).toEqual(inicial);
  });

  it("conserva cambios paralelos en pasos distintos y el inicio después de desmarcar todo tras vencer", async () => {
    const tarea = await nuevaTarea();
    const [uno, dos] = await leerPasos(tarea);
    const resultados = await enPar(
      () => ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(uno, true)]),
      () => ejecutar(estudiante2, tarea, "guardar_avance_estudiante", [cambio(dos, true)]),
    );
    for (const resultado of resultados) expect(resultado.error).toBeNull();

    const guardados = await estado(tarea);
    expect(guardados.pasos.map((paso) => paso.marcado_por)).toEqual([responsable1.id, responsable2.id]);
    expect(guardados.pasos.map((paso) => paso.marcado_por_nombre)).toEqual([responsable1.nombre, responsable2.nombre]);
    expect(guardados.pasos.map((paso) => paso.marcado_en)).toContain(guardados.tarea.iniciada_en);
    expect(guardados.tarea.iniciada_en).toBeTruthy();
    expect(guardados.tarea.terminada_en).toBeNull();

    const token = (await admin.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: tarea })).data;
    expect(token).toEqual(expect.any(String));
    const fecha = await admin.rpc("actualizar_tarea_admin", {
      p_token: token,
      ...edicion(tarea, guardados), p_vence_en: new Date(Date.now() - 3_600_000).toISOString(),
    });
    expect(fecha.error).toBeNull();

    for (const [indice, sesion] of [estudiante1, estudiante2].entries()) {
      const resultado = await ejecutar(sesion, tarea, "guardar_avance_estudiante", [cambio(guardados.pasos[indice], false)]);
      expect(resultado.error).toBeNull();
    }
    const sinMarcas = await estado(tarea);
    expect(sinMarcas.pasos.map((paso) => paso.marcado_en)).toEqual([null, null]);
    expect(sinMarcas.tarea.iniciada_en).toBe(guardados.tarea.iniciada_en);
    expect(sinMarcas.tarea.tiene_actividad).toBe(true);
    expect(sinMarcas.tarea.terminada_en).toBeNull();

    const cierre = await ejecutar(estudiante2, tarea, "confirmar_tarea_estudiante",
      sinMarcas.pasos.map((paso) => cambio(paso, true)));
    expect(cierre.data?.estado).toBe("confirmada");
    const cerrada = await leerTarea(tarea);
    expect(cerrada.iniciada_en).toBe(guardados.tarea.iniciada_en);
    expect(cerrada.terminada_por).toBe(responsable2.id);
  });

  it("conserva al primer autor y rechaza tanto el desmarcado ajeno como una versión obsoleta", async () => {
    const tarea = await nuevaTarea(["Uno"]);
    const [paso] = await leerPasos(tarea);
    const resultados = await enPar(
      () => ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(paso, true)]),
      () => ejecutar(estudiante2, tarea, "guardar_avance_estudiante", [cambio(paso, true)]),
    );
    for (const resultado of resultados) expect(resultado.error).toBeNull();
    const [marcado] = await leerPasos(tarea);
    expect([responsable1.id, responsable2.id]).toContain(marcado.marcado_por);
    for (const resultado of resultados) {
      expect(resultado.data.progreso.pasos[0].marcadoEn).toBe(marcado.marcado_en);
      expect(resultado.data.progreso.pasos[0].marcadoPor).toBe(marcado.marcado_por_nombre);
    }

    const [autor, otro] = marcado.marcado_por === responsable1.id
      ? [estudiante1, estudiante2] : [estudiante2, estudiante1];
    expect((await ejecutar(otro, tarea, "guardar_avance_estudiante", [cambio(marcado, false)])).error?.code).toBe("P0805");
    expect((await leerPasos(tarea))[0]).toEqual(marcado);

    const desmarcar = cambio(marcado, false);
    expect((await ejecutar(autor, tarea, "guardar_avance_estudiante", [desmarcar])).error).toBeNull();
    expect((await ejecutar(autor, tarea, "guardar_avance_estudiante", [desmarcar])).error?.code).toBe("P0805");
    expect((await leerPasos(tarea))[0].marcado_por).toBeNull();
  });

  it("rechaza un borrador tras retirar la asignación y conserva la autoría previa", async () => {
    const tarea = await nuevaTarea(["Uno"]);
    const [paso] = await leerPasos(tarea);
    expect((await ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(paso, true)])).error).toBeNull();
    const anterior = await estado(tarea);

    const token = (await admin.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: tarea })).data;
    expect(token).toEqual(expect.any(String));
    const retiro = await admin.rpc("actualizar_tarea_admin", {
      p_token: token,
      ...edicion(tarea, anterior), p_responsables: [responsable2.id],
    });
    expect(retiro.error).toBeNull();
    expect(await avisos(estudiante1, tarea)).toHaveLength(0);
    expect(await avisos(estudiante2, tarea)).toHaveLength(1);
    expect((await estudiante1.rpc("abrir_tarea_estudiante", { p_tarea: tarea })).error?.code).toBe("P0801");
    const editar = await ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(anterior.pasos[0], false)]);
    expect(editar.error?.code).toBe("P0801");
    const confirmar = await ejecutar(estudiante1, tarea, "confirmar_tarea_estudiante");
    expect(confirmar.error?.code).toBe("P0801");
    expect(await estado(tarea)).toEqual({
      ...anterior,
      asignaciones: [{ estudiante_id: responsable2.id }],
    });
  });

  it("exige R18, rechaza el acceso directo y revierte datos y pasos de una edición inválida", async () => {
    const tarea = await nuevaTarea();
    const inicial = await estado(tarea);
    const entrada = { ...edicion(tarea, inicial), p_lugar: "Nuevo lugar", p_token: null, p_pasos: [], p_responsables: [responsable2.id] };
    expect((await estudiante1.rpc("actualizar_tarea_admin", entrada)).error?.code).toBe("42501");
    expect((await admin.rpc("actualizar_tarea_admin", entrada)).error?.message).toContain("R18");
    const token = (await admin.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: tarea })).data;
    expect(token).toEqual(expect.any(String));
    expect((await admin2.rpc("actualizar_tarea_admin", { ...entrada, p_token: token })).error?.message).toContain("R18");
    expect((await admin.from("tareas").update({ lugar: "Directo" }).eq("id", tarea)).error?.code).toBe("42501");
    expect((await admin.rpc("actualizar_tarea_admin", { ...entrada, p_token: token })).error?.message).toContain("S-34");
    expect(await estado(tarea)).toEqual(inicial);
    const reintento = await admin.rpc("actualizar_tarea_admin", {
      ...entrada, p_token: token, p_pasos: [{ texto: "Nuevo paso" }],
    });
    expect(reintento.error).toBeNull();
    const final = await estado(tarea);
    expect(final.tarea.lugar).toBe("Nuevo lugar");
    expect(final.pasos.map((paso) => paso.texto)).toEqual(["Nuevo paso"]);
    expect(final.asignaciones).toEqual([{ estudiante_id: responsable2.id }]);
    const siguiente = (await admin2.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: tarea })).data;
    expect(siguiente).toEqual(expect.any(String));
    await admin2.rpc("gestionar_bloqueo_tarea", { p_tarea: tarea, p_operacion: "liberar", p_token: siguiente });
  });

  it("coordina la edición y el guardado concurrentes sin mezclar fecha, pasos y asignaciones", async () => {
    const tarea = await nuevaTarea(["Uno", "Dos"]);
    const anterior = await estado(tarea);
    const [primero, segundo] = anterior.pasos;
    const token = (await admin.rpc("gestionar_bloqueo_tarea", { p_operacion: "adquirir", p_tarea: tarea })).data;
    expect(token).toEqual(expect.any(String));
    const vence = new Date(Date.now() + 7_200_000).toISOString();
    const [administrativo, estudiante] = await enPar(
      () => admin.rpc("actualizar_tarea_admin", {
        p_token: token,
        ...edicion(tarea, anterior), p_lugar: "Auditorio", p_vence_en: vence,
        p_pasos: [{ id: segundo.id, texto: "Segundo corregido" }],
        p_responsables: [responsable2.id],
      }),
      () => ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(primero, true)]),
    );
    expect(administrativo.error).toBeNull();
    expect([undefined, "P0801"]).toContain(estudiante.error?.code);
    const final = await estado(tarea);
    expect(final.tarea.lugar).toBe("Auditorio");
    expect(Date.parse(final.tarea.vence_en)).toBe(Date.parse(vence));
    expect(final.asignaciones).toEqual([{ estudiante_id: responsable2.id }]);
    expect(final.pasos.at(-1)?.texto).toBe("Segundo corregido");
    if (estudiante.error) {
      expect(final.pasos.map((paso) => paso.id)).toEqual([segundo.id]);
      expect(final.tarea.iniciada_en).toBeNull();
    } else {
      expect(final.pasos[0]).toMatchObject({ id: primero.id, texto: "Uno", marcado_por: responsable1.id });
      expect(final.tarea.iniciada_en).toBe(final.pasos[0].marcado_en);
    }
  });

  it("coordina un editor con bloqueo renovado y la confirmación del estudiante", async () => {
    const tarea = await nuevaTarea(["Paso"]);
    const [paso] = (await estado(tarea)).pasos;
    expect((await ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(paso, true)])).error).toBeNull();
    const inicial = await estado(tarea);
    const tomar = await admin.rpc("gestionar_bloqueo_tarea", { p_tarea: tarea, p_operacion: "adquirir" });
    expect(tomar.error).toBeNull();
    expect(tomar.data).toEqual(expect.any(String));
    const token = tomar.data;
    const segundaPestana = await admin.rpc("gestionar_bloqueo_tarea", { p_tarea: tarea, p_operacion: "adquirir" });
    expect(segundaPestana.error).toBeNull();
    expect(segundaPestana.data).toBeNull();
    const renovar = await admin.rpc("gestionar_bloqueo_tarea", {
      p_tarea: tarea, p_operacion: "renovar", p_token: token,
    });
    expect(renovar.error).toBeNull();
    expect(renovar.data).toBe(token);
    const [edicionAdmin, confirmacion] = await enPar(
      () => admin.rpc("actualizar_tarea_admin", { ...edicion(tarea, inicial), p_lugar: "Auditorio", p_token: token }),
      () => ejecutar(estudiante1, tarea, "confirmar_tarea_estudiante"),
    );
    expect(confirmacion.error).toBeNull();
    if (edicionAdmin.error) expect(edicionAdmin.error.message).toContain("R29");
    const final = await estado(tarea);
    expect(final.tarea.terminada_por).toBe(responsable1.id);
    expect(final.tarea.lugar).toBe(edicionAdmin.error ? inicial.tarea.lugar : "Auditorio");
    expect(final.pasos).toEqual(inicial.pasos);
    expect(final.tarea.iniciada_en).toBe(inicial.tarea.iniciada_en);
  });

  it("revierte por completo un guardado fallido y una confirmación con pasos pendientes", async () => {
    const tarea = await nuevaTarea();
    const inicial = await estado(tarea);
    const [uno, dos] = inicial.pasos;
    const observaciones = { esperado: null, valor: "Debe revertirse" };
    const segundoObsoleto = { ...cambio(dos, true), esperado: { ...cambio(dos, true).esperado, texto: "Anterior" } };
    const guardado = await ejecutar(estudiante1, tarea, "guardar_avance_estudiante",
      [cambio(uno, true), segundoObsoleto], observaciones);
    expect(guardado.error?.code).toBe("P0805");
    expect(await estado(tarea)).toEqual(inicial);

    const confirmacion = await ejecutar(estudiante1, tarea, "confirmar_tarea_estudiante",
      [cambio(uno, true)], observaciones);
    expect(confirmacion.error?.code).toBe("P0806");
    expect(await estado(tarea)).toEqual(inicial);
  });

  it("registra un solo cierre entre dos confirmaciones y deja la tarea inmutable", async () => {
    const tarea = await nuevaTarea(["Uno"]);
    const [paso] = await leerPasos(tarea);
    expect((await ejecutar(estudiante1, tarea, "guardar_avance_estudiante", [cambio(paso, true)])).error).toBeNull();
    const resultados = await enPar(
      () => ejecutar(estudiante1, tarea, "confirmar_tarea_estudiante"),
      () => ejecutar(estudiante2, tarea, "confirmar_tarea_estudiante"),
    );
    const ganador = resultados.findIndex((resultado) => resultado.error === null);
    expect(ganador).toBeGreaterThanOrEqual(0);
    expect(resultados[ganador].data?.estado).toBe("confirmada");
    expect(resultados[1 - ganador].error?.code).toBe("P0802");
    const final = await estado(tarea);
    expect(final.tarea.terminada_en).toBe(resultados[ganador].data?.terminadaEn);
    expect(final.tarea.terminada_por).toBe([responsable1.id, responsable2.id][ganador]);
    expect((await ejecutar(estudiante2, tarea, "guardar_avance_estudiante", [], { esperado: null, valor: "Tarde" }))
      .error?.code).toBe("P0802");
    expect(await estado(tarea)).toEqual(final);
  });

  it("bloquea una vencida sin actividad sin ocultarla a sus responsables", async () => {
    const tarea = await nuevaTarea(["Uno"], true);
    const inicial = await estado(tarea);
    const lectura = await estudiante1.from("tareas").select("id").eq("id", tarea).single();
    expect(lectura.data?.id).toBe(tarea);
    expect(inicial.tarea).toMatchObject({ iniciada_en: null, tiene_actividad: false });
    const cambios = [cambio(inicial.pasos[0], true)];
    const observaciones = { esperado: null, valor: "Fuera de plazo" };
    for (const operacion of ["guardar_avance_estudiante", "confirmar_tarea_estudiante"] as const) {
      expect((await ejecutar(estudiante1, tarea, operacion, cambios, observaciones)).error?.code).toBe("P0803");
    }
    expect(await estado(tarea)).toEqual(inicial);
  });

  it.skipIf(!tareaHistorica)("distingue actividad histórica sin inicio verificable y preserva sus datos", async () => {
    const tarea = tareaHistorica!;
    const anterior = await estado(tarea);
    expect(anterior.tarea).toMatchObject({ iniciada_en: null, tiene_actividad: true, terminada_en: null });
    expect(Date.parse(anterior.tarea.vence_en)).toBeLessThan(Date.now());
    const lectura = await estudiante1.from("tareas").select("id").eq("id", tarea).single();
    expect(lectura.data?.id).toBe(tarea);
    for (const operacion of ["guardar_avance_estudiante", "confirmar_tarea_estudiante"] as const) {
      const respuesta = await ejecutar(estudiante1, tarea, operacion);
      expect(respuesta.error?.code).toBe("P0807");
    }
    expect(await estado(tarea)).toEqual(anterior);
  });
});
