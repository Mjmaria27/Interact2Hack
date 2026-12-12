import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { origenSupabaseLocal } from "./solo-loopback";

const aislado = process.env.SPEC08_TEST_AISLADO === "1";
if (aislado && origenSupabaseLocal(process.env.NEXT_PUBLIC_SUPABASE_URL)
  !== origenSupabaseLocal(process.env.SPEC08_TEST_SUPABASE_URL)) {
  throw new Error("Las regresiones deben usar el mismo Supabase local que SPEC-08.");
}

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  test: {
    include: [
      "tests/integration/ejecucion-concurrente.test.ts",
      ...(aislado ? [
        "tests/integration/base-de-datos.test.ts",
        "tests/integration/gestion-tareas.test.ts",
        "tests/integration/tablero.test.ts",
      ] : []),
    ],
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
