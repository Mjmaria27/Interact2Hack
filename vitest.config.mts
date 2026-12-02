import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    env: loadEnv("test", process.cwd(), ""), // lee .env.local para las pruebas de integración
    include: ["tests/**/*.test.ts"],
    testTimeout: 30000,
  },
});
