import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SolicitudGuardarAvance } from "@/domain/ejecucion-tarea";
import { ejecutarEscrituraEstudiante } from "@/server/tareas/ejecucion-estudiante";

vi.mock("server-only", () => ({}));

const tareaId = "74a3ce62-b9c2-4c17-a5dd-aa949ae9df09";
const instante = "2026-12-11T15:24:12.123456+00:00";
const solicitud: SolicitudGuardarAvance = { operacion: "guardar", tareaId, pasos: [] };
const progreso = { tareaId, pasos: [], observaciones: null, iniciadaEn: instante };
const fetchSimulado = vi.fn<typeof fetch>();
const supabase = createClient("https://supabase.example.test", "clave-ficticia", {
  global: { fetch: fetchSimulado },
  auth: { persistSession: false, autoRefreshToken: false },
});

describe("Adaptador de escritura de SPEC-08", () => {
  beforeEach(() => fetchSimulado.mockReset());

  it("usa la RPC de guardar y omite las observaciones sin editar", async () => {
    const respuesta = { estado: "guardada", progreso };
    fetchSimulado.mockResolvedValueOnce(Response.json(respuesta));

    await expect(ejecutarEscrituraEstudiante(supabase, solicitud)).resolves.toEqual(respuesta);
    const [destino, opciones] = fetchSimulado.mock.calls[0];
    expect(new URL(String(destino)).pathname).toBe("/rest/v1/rpc/guardar_avance_estudiante");
    expect(JSON.parse(String(opciones?.body))).toEqual({ p_tarea: tareaId, p_pasos: [] });
  });

  it("usa la RPC de confirmación y conserva un borrado explícito", async () => {
    const respuesta = { estado: "confirmada", progreso, terminadaEn: instante };
    fetchSimulado.mockResolvedValueOnce(Response.json(respuesta));

    await expect(ejecutarEscrituraEstudiante(supabase, {
      ...solicitud,
      operacion: "confirmar",
      observaciones: { esperado: "Texto anterior", valor: null },
    })).resolves.toEqual(respuesta);
    const [destino, opciones] = fetchSimulado.mock.calls[0];
    expect(new URL(String(destino)).pathname).toBe("/rest/v1/rpc/confirmar_tarea_estudiante");
    expect(JSON.parse(String(opciones?.body))).toMatchObject({
      p_observaciones: { esperado: "Texto anterior", valor: null },
    });
  });

  it.each([
    ["P0801", "sin_asignacion"],
    ["P0802", "terminada"],
    ["P0803", "vencida_sin_inicio"],
    ["P0804", "datos_invalidos"],
    ["P0805", "conflicto"],
    ["P0806", "pasos_pendientes"],
    ["P0807", "inicio_no_verificable"],
    ["42501", "sin_asignacion"],
    ["55P03", "error_recuperable"],
    ["40P01", "error_recuperable"],
    ["PGRST202", "error_recuperable"],
  ])("traduce %s a %s sin exponer el mensaje interno", async (codigo, estado) => {
    fetchSimulado.mockResolvedValueOnce(Response.json({ code: codigo, message: "Mensaje interno" }, { status: 400 }));
    await expect(ejecutarEscrituraEstudiante(supabase, solicitud)).resolves.toEqual({ estado });
  });

  it.each([
    null,
    { estado: "confirmada", progreso, terminadaEn: instante },
    { estado: "guardada", progreso: { ...progreso, tareaId: "16da9c35-d7e8-4a99-8e77-c4a551d10040" } },
    { estado: "guardada", progreso: { ...progreso, iniciadaEn: "fecha inválida" } },
  ])("rechaza una respuesta de éxito incompatible con la solicitud %#", async (respuesta) => {
    fetchSimulado.mockResolvedValueOnce(Response.json(respuesta));
    await expect(ejecutarEscrituraEstudiante(supabase, solicitud)).resolves.toEqual({ estado: "error_recuperable" });
  });
});
