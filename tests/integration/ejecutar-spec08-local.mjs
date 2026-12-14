import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { fetchSupabaseLocal, origenSupabaseLocal } from "./solo-loopback.ts";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const proyecto = `i2h-spec08-${randomUUID().replaceAll("-", "").slice(0, 16)}`;
const temporal = join(tmpdir(), proyecto);
const migraciones = join(repo, "supabase", "migrations");
const aperturas = "20261214000005_aperturas_notificaciones.sql";
const etapaFinal = "20261202000004_ejecucion_estudiante.sql";
const cuentas = [
  "admin@interact2hack.test", "admin2@interact2hack.test", "superadmin@interact2hack.test",
  "estudiante1@interact2hack.test", "estudiante2@interact2hack.test", "estudiante3@interact2hack.test",
];
const puertos = ["API", "DB", "DB_SHADOW", "DB_POOLER", "STUDIO", "LOCAL_SMTP", "ANALYTICS"];

// Las herramientas se ejecutan fuera del repositorio, sin enlaces ni variables
// de un proyecto hospedado. No pasar opciones de proxy de Node ni de Docker.
const entorno = Object.fromEntries(Object.entries(process.env).filter(([nombre]) =>
  !/^(?:SUPABASE_|SPEC08_TEST_|DOCKER_|PG[A-Z_]|NODE_OPTIONS$|NODE_USE_ENV_PROXY$|(?:HTTP|HTTPS|ALL|NO)_PROXY$)/i.test(nombre),
));

function comando(programa, args, { cwd = temporal, env = entorno, entrada, mostrar = false } = {}) {
  // npm expone Supabase como supabase.cmd en Windows. Solo los subcomandos
  // fijos de la CLI pasan por cmd.exe; las rutas y los datos no se interpolan.
  const usaShim = process.platform === "win32" && programa === "supabase";
  const resultado = spawnSync(usaShim ? "cmd.exe" : programa, usaShim ? ["/d", "/c", programa, ...args] : args, {
    cwd, env, input: entrada, encoding: "utf8", windowsHide: true,
    stdio: mostrar ? "inherit" : ["pipe", "pipe", "pipe"],
  });
  if (resultado.error?.code === "ENOENT") {
    throw new Error(`No se encontró ${programa}. Comprueba los requisitos y el PATH.`);
  }
  if (resultado.error || resultado.status !== 0) {
    // start/status pueden imprimir claves. Nunca incluir su salida en el error.
    const detalle = args[0] === "status" ? "" : resultado.stderr?.split(/\r?\n/)
      .filter((linea) => /error|failed|denied|timeout|not available|does not exist/i.test(linea)
        && !/sb_secret_|sb_publishable_|eyJ|service.role|password|postgres(?:ql)?:\/\//i.test(linea))
      .slice(-4).join("\n");
    throw new Error(`Falló ${programa} ${args[0]} (código ${resultado.status ?? "no disponible"}).${detalle ? `\n${detalle}` : ""}`);
  }
  return resultado.stdout?.trim();
}

async function reservarPuertos() {
  const servidores = [];
  try {
    for (const nombre of puertos) {
      const servidor = createServer();
      servidores.push(servidor);
      await new Promise((resolver, rechazar) => {
        servidor.once("error", rechazar);
        servidor.listen(0, "127.0.0.1", resolver);
      });
      entorno[`SUPABASE_${nombre}_PORT`] = String(servidor.address().port);
    }
  } finally {
    await Promise.all(servidores.filter((servidor) => servidor.listening)
      .map((servidor) => new Promise((resolver) => servidor.close(resolver))));
  }
}

function dockerLocal() {
  const host = process.env.DOCKER_HOST || comando("docker", [
    "context", "inspect", ...(process.env.DOCKER_CONTEXT ? [process.env.DOCKER_CONTEXT] : []),
    "--format", "{{.Endpoints.docker.Host}}",
  ], { cwd: tmpdir() });
  if (!/^npipe:\/\/\/\/\.\/pipe\/(?:docker_engine|dockerDesktopLinuxEngine)$/i.test(host)
      && !/^unix:\/\/\/(?:var\/run\/docker\.sock|run\/docker\.sock|[^\r\n]+\/\.docker\/run\/docker\.sock)$/.test(host)) {
    throw new Error("Se requiere un socket local de Docker; no se admiten contextos TCP o SSH.");
  }
  entorno.DOCKER_HOST = host;
  if (comando("docker", ["info", "--format", "{{.OSType}}"], { cwd: tmpdir() }) !== "linux") {
    throw new Error("Docker Desktop debe estar iniciado con contenedores Linux.");
  }
}

function prepararProyecto() {
  const archivos = readdirSync(migraciones).filter((nombre) => nombre.endsWith(".sql")).sort();
  if (archivos.length !== 5 || archivos.at(-2) !== etapaFinal || archivos.at(-1) !== aperturas) {
    throw new Error("Revisa el orden de migraciones antes de preparar el fixture histórico.");
  }
  mkdirSync(temporal);
  comando("supabase", ["init"]);
  const destino = join(temporal, "supabase", "migrations");
  mkdirSync(destino, { recursive: true });
  for (const archivo of archivos.slice(0, -2)) {
    copyFileSync(join(migraciones, archivo), join(destino, archivo));
  }
  return destino;
}

async function crearCuentas(origen, clave, password) {
  const fetchLocal = fetchSupabaseLocal(origen);
  for (const email of cuentas) {
    const supabase = createClient(origen, clave, {
      global: { fetch: fetchLocal },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error || !data.session || data.user?.email !== email) {
      throw new Error(`Auth local no creó una sesión para la cuenta ficticia ${email}.`);
    }
  }
}

async function ejecutar() {
  const vitest = join(repo, "node_modules", "vitest", "vitest.mjs");
  if (!existsSync(vitest)) throw new Error("Instala las dependencias del repositorio antes de usar el lanzador.");
  dockerLocal();
  const version = comando("supabase", ["--version"], { cwd: tmpdir() });
  console.log(`Supabase CLI: ${version}`);

  const destino = prepararProyecto();
  Object.assign(entorno, {
    SUPABASE_AUTH_EMAIL_ENABLE_CONFIRMATIONS: "false",
    SUPABASE_DB_SEED_ENABLED: "false",
  });
  await reservarPuertos();
  const red = `${proyecto}-loopback`;
  comando("docker", ["network", "create", "--opt", "com.docker.network.bridge.host_binding_ipv4=127.0.0.1", red]);
  try {
    console.log("Iniciando el proyecto desechable con las migraciones anteriores a SPEC-08.");
    comando("supabase", ["start", "--network-id", red]);
    const salida = comando("supabase", ["status", "-o", "json"]);
    let estado;
    try {
      estado = JSON.parse(salida);
    } catch {
      throw new Error("Supabase CLI no devolvió un estado local en formato JSON.");
    }
    const origen = origenSupabaseLocal(estado.API_URL);
    const clave = estado.PUBLISHABLE_KEY;
    if (typeof clave !== "string" || !clave.startsWith("sb_publishable_")) {
      throw new Error("Se requiere una versión de Supabase CLI que exponga la clave publicable local.");
    }

    const contrasena = `${randomBytes(24).toString("base64url")}aA1!`;
    const tareaHistorica = randomUUID();
    const contenedor = `supabase_db_${proyecto}`;
    comando("docker", ["inspect", "--format", "{{.Id}}", contenedor]);
    await crearCuentas(origen, clave, contrasena);
    comando("docker", ["exec", "-i", contenedor, "psql", "-X", "-U", "postgres", "-d", "postgres",
      "-v", "ON_ERROR_STOP=1", "-v", `tarea_historica=${tareaHistorica}`], {
      entrada: readFileSync(join(repo, "tests", "sql", "spec-08-fixture-local.sql"), "utf8"),
    });

    console.log("Creadas las seis cuentas y la tarea histórica. Aplicando SPEC-08 al proyecto temporal.");
    copyFileSync(join(migraciones, etapaFinal), join(destino, etapaFinal));
    copyFileSync(join(migraciones, aperturas), join(destino, aperturas));
    comando("supabase", ["migration", "up"]);
    comando("docker", ["exec", "-i", contenedor, "psql", "-X", "-U", "postgres", "-d", "postgres",
      "-v", "ON_ERROR_STOP=1"], {
      entrada: readFileSync(join(repo, "tests", "sql", "spec-08-permisos-y-plazo.sql"), "utf8"),
    });
    console.log("Comprobaciones SQL de permisos, plazos y bloqueo administrativo aprobadas.");
    comando(process.execPath, [vitest, "run", "--config", "tests/integration/spec08.vitest.config.mts"], {
      cwd: repo, mostrar: true, env: {
        ...entorno,
        SPEC08_TEST_AISLADO: "1",
        SPEC08_TEST_SUPABASE_URL: origen,
        SPEC08_TEST_SUPABASE_PUBLISHABLE_KEY: clave,
        SPEC08_TEST_DEMO_PASSWORD: contrasena,
        SPEC08_TEST_ESTUDIANTE_AJENO: cuentas.at(-1),
        SPEC08_TEST_TAREA_HISTORICA_ID: tareaHistorica,
        NEXT_PUBLIC_SUPABASE_URL: origen,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave,
        DEMO_PASSWORD: contrasena,
      },
    });
  } finally {
    try {
      comando("supabase", ["stop"]);
      console.log(`Proyecto local detenido. Directorio temporal: ${temporal}`);
    } catch {
      console.error(`No se pudo detener el proyecto temporal. Ejecuta supabase stop desde: ${temporal}`);
      process.exitCode = 1;
    }
    try {
      comando("docker", ["network", "rm", red]);
    } catch {
      console.error(`No se pudo retirar la red local de SPEC-08: ${red}`);
      process.exitCode = 1;
    }
  }
}

await ejecutar().catch((error) => {
  console.error(error instanceof Error ? error.message : "Falló la ejecución local de SPEC-08.");
  process.exitCode = 1;
});
