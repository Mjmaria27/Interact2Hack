// Hook de revisión (SPEC-02, #8). Evento Stop de Claude Code.
// Ejecuta lint y typecheck si hay cambios de código relevantes sin comprobar.
// Exit 0: permite finalizar. Exit 2: bloquea y devuelve el error al agente.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const cache = join(root, ".claude", "hooks", ".last-pass");

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  // Sin entrada válida: se continúa con valores por defecto.
}
// Evita bucles: si el agente ya continuó por un bloqueo previo, no vuelve a bloquear.
if (input.stop_hook_active) process.exit(0);

const git = spawnSync("git", ["status", "--porcelain", "-uall"], { cwd: root, encoding: "utf8" });
if (git.status !== 0) process.exit(0); // Fuera de un repo Git: no se revisa.

const relevant = /^(src\/|public\/|next\.config\.|tsconfig|eslint\.config\.|package(-lock)?\.json$)|\.(tsx?|jsx?|mjs|cjs|css)$/;
const files = git.stdout
  .split("\n")
  .filter(Boolean)
  .map((l) => l.slice(3).split(" -> ").pop().replace(/^"|"$/g, ""))
  .filter((f) => !f.startsWith("docs/") && !f.startsWith(".claude/") && !f.endsWith(".md"))
  .filter((f) => relevant.test(f));

if (files.length === 0) process.exit(0); // Solo documentación u otros archivos: no se revisa.

// Huella del estado actual; si ya pasó la revisión con este estado, no se repite.
const hash = createHash("sha1");
for (const f of files.sort()) {
  const p = join(root, f);
  hash.update(f + (existsSync(p) ? statSync(p).size + ":" + readFileSync(p) : "deleted"));
}
const digest = hash.digest("hex");
if (existsSync(cache) && readFileSync(cache, "utf8") === digest) process.exit(0);

const fallos = [];
for (const script of ["lint", "typecheck"]) {
  const r = spawnSync("npm", ["run", script, "--silent"], { cwd: root, encoding: "utf8", shell: true });
  if (r.status !== 0) fallos.push(`npm run ${script} falló:\n${(r.stdout + r.stderr).trim().slice(-3000)}`);
}

if (fallos.length > 0) {
  console.error(`Revisión automática: corrija estos errores antes de finalizar.\n\n${fallos.join("\n\n")}`);
  process.exit(2);
}
writeFileSync(cache, digest);
process.exit(0);
