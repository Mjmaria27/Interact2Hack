import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerTareaEstudiante, obtenerTareasEstudiante } from "@/server/tareas/estudiantes";

const { fetchSimulado } = vi.hoisted(() => ({ fetchSimulado: vi.fn<typeof fetch>() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/supabase/server", () => ({
  crearClienteServidor: async () =>
    createClient("https://supabase.example.test", "clave-ficticia", {
      global: { fetch: fetchSimulado },
      auth: { persistSession: false, autoRefreshToken: false },
    }),
}));

const estudianteId = "5afedaa2-cd11-4abc-b2e1-be55930a5517";
const tareaId = "c0ad52cf-dcf5-47b0-adec-2f2206b5fcb2";

describe("Consultas de tareas del estudiante", () => {
  beforeEach(() => {
    fetchSimulado.mockReset();
  });

  it("solicita solo tareas con asignación propia e incluye sus pasos ordenados", async () => {
    const tareas = [{ id: tareaId, pasos: [{ id: "paso-1" }] }];
    fetchSimulado.mockResolvedValueOnce(Response.json(tareas));

    await expect(obtenerTareasEstudiante(estudianteId)).resolves.toEqual(tareas);

    const [destino, opciones] = fetchSimulado.mock.calls[0];
    const url = new URL(String(destino));
    expect(opciones?.method).toBe("GET");
    expect(url.pathname).toBe("/rest/v1/tareas");
    expect(url.searchParams.get("select")).toContain("asignacion:tarea_responsables!inner()");
    expect(url.searchParams.get("select")).toContain("pasos:tarea_pasos(*)");
    expect(url.searchParams.get("asignacion.estudiante_id")).toBe(`eq.${estudianteId}`);
    expect(url.searchParams.get("pasos.order")).toBe("orden.asc");
    expect(url.searchParams.get("order")).toBe("vence_en.asc,id.asc");
  });

  it("devuelve el mismo resultado ausente para una tarea inexistente o filtrada por RLS", async () => {
    fetchSimulado.mockResolvedValueOnce(Response.json([]));

    await expect(obtenerTareaEstudiante(estudianteId, tareaId)).resolves.toBeNull();

    const url = new URL(String(fetchSimulado.mock.calls[0][0]));
    expect(url.searchParams.get("asignacion.estudiante_id")).toBe(`eq.${estudianteId}`);
    expect(url.searchParams.get("id")).toBe(`eq.${tareaId}`);
  });

  it("rechaza un identificador inválido antes de consultar Supabase", async () => {
    await expect(obtenerTareaEstudiante(estudianteId, "invalido")).resolves.toBeNull();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it("distingue un fallo de consulta de la ausencia de una tarea", async () => {
    fetchSimulado.mockResolvedValueOnce(Response.json({ message: "Fallo de consulta" }, { status: 400 }));

    await expect(obtenerTareaEstudiante(estudianteId, tareaId)).rejects.toThrow("detalle");
  });
});
