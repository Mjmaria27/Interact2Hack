import { describe, expect, it, vi } from "vitest";
import { fetchSupabaseLocal, origenSupabaseLocal } from "../integration/solo-loopback";

describe("Aislamiento de la integración de SPEC-08", () => {
  it.each([
    ["http://localhost:54321", "http://localhost:54321"],
    ["http://127.0.0.1:54321/", "http://127.0.0.1:54321"],
    ["https://[::1]:54321", "https://[::1]:54321"],
  ])("admite el origen loopback explícito %s", (url, origen) => {
    expect(origenSupabaseLocal(url)).toBe(origen);
  });

  it.each([
    undefined,
    "https://proyecto.supabase.co",
    "http://192.168.0.10:54321",
    "http://0.0.0.0:54321",
    "http://localhost.example.test",
    "http://localhost@servidor.example.test",
    "http://usuario@127.0.0.1",
    "http://127.1",
    "http://2130706433",
    "http://[0:0:0:0:0:0:0:1]",
    "http://[::ffff:127.0.0.1]",
    "http://localhost:99999",
    "http://localhost?destino=remoto",
    "http://localhost/#remoto",
    "http://localhost/rest/v1",
    "http://localhost\n",
    "ftp://localhost",
  ])("rechaza una URL no autorizada %#", (url) => {
    expect(() => origenSupabaseLocal(url)).toThrow(/SPEC-08/);
  });

  it("bloquea otros destinos por solicitud e impide seguir redirecciones", async () => {
    const enviar = vi.fn<typeof fetch>().mockResolvedValue(new Response(null));
    const peticion = fetchSupabaseLocal("http://localhost:54321", enviar);
    await expect(peticion("https://proyecto.supabase.co/rest/v1/tareas")).rejects.toThrow(/bloqueó/);
    await expect(peticion("http://localhost:54322/rest/v1/tareas")).rejects.toThrow(/bloqueó/);
    expect(enviar).not.toHaveBeenCalled();

    const entrada = new Request("http://localhost:54321/auth/v1/signup", { method: "POST" });
    await peticion(entrada, { redirect: "follow" });
    expect(enviar).toHaveBeenCalledExactlyOnceWith(entrada, { redirect: "error" });
  });
});
