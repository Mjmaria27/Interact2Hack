import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { actualizarTarea, crearTarea } from "@/server/tareas-escritura";

const id = "92604503-c91f-4810-b36c-d97f8052c187";
const datos = {
  descripcion: "Preparar el aula",
  lugar: "Auditorio",
  venceEn: "2026-12-11T15:30:00Z",
  pasos: [{ texto: "Colocar las sillas" }],
  responsables: [],
  indicacionesAdmin: "Usar la entrada norte",
};
const fetchSimulado = vi.fn<typeof fetch>();
const supabase = createClient("https://supabase.example.test", "clave-ficticia", {
  global: { fetch: fetchSimulado },
  auth: { persistSession: false, autoRefreshToken: false },
});

describe("Escrituras administrativas", () => {
  beforeEach(() => fetchSimulado.mockReset());

  it("envía las indicaciones solamente en la RPC de creación", async () => {
    fetchSimulado.mockResolvedValueOnce(Response.json(id));
    await expect(crearTarea(supabase, datos)).resolves.toEqual({ ok: true, datos: { id } });
    const [url, opciones] = fetchSimulado.mock.calls[0];
    expect(new URL(String(url)).pathname).toBe("/rest/v1/rpc/crear_tarea_con_indicaciones");
    const payload = JSON.parse(String(opciones?.body));
    expect(payload.p_indicaciones_admin).toBe(datos.indicacionesAdmin);
    expect(payload).not.toHaveProperty("p_observaciones");
  });

  it("edita con una sola llamada que incluye fecha, pasos y responsables", async () => {
    fetchSimulado.mockResolvedValueOnce(Response.json(id));
    await expect(actualizarTarea(supabase, id, datos, id)).resolves.toMatchObject({ ok: true });
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    const [url, opciones] = fetchSimulado.mock.calls[0];
    expect(new URL(String(url)).pathname).toBe("/rest/v1/rpc/actualizar_tarea_admin");
    expect(JSON.parse(String(opciones?.body))).toEqual({
      p_tarea: id, p_descripcion: datos.descripcion, p_lugar: datos.lugar, p_vence_en: datos.venceEn,
      p_pasos: datos.pasos, p_responsables: datos.responsables, p_token: id,
    });
  });

  it.each([
    ["55P03", "lock not available", "bloqueada"],
    ["P0818", "El bloqueo de edición está ocupado o caducó (R18)", "bloqueo_perdido"],
    ["P0001", "Una tarea terminada no se puede editar (R29)", "terminada"],
    ["42501", "Solo un administrador puede gestionar tareas", "permiso"],
  ])("mapea el rechazo %s sin hacer escrituras adicionales", async (code, message, codigo) => {
    fetchSimulado.mockResolvedValueOnce(Response.json({ code, message }, { status: 400 }));
    await expect(actualizarTarea(supabase, id, datos, id)).resolves.toMatchObject({ ok: false, codigo });
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });
});
