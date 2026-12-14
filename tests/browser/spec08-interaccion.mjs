import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as esperar } from "node:timers/promises";
import { build } from "vite";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const temporal = await mkdtemp(join(tmpdir(), "i2h-checklist-navegador-"));
const salida = await build({
  configFile: false, envDir: false, root: repo,
  define: { "process.env.NODE_ENV": JSON.stringify("production"), "process.env": "{}" },
  resolve: { alias: { "@": join(repo, "src") } },
  build: {
    write: false,
    lib: {
      entry: join(repo, "tests/browser/spec08-fixture.tsx"),
      name: "Spec08",
      formats: ["iife"],
    },
  },
});
const paquete = salida[0].output.find((archivo) => archivo.type === "chunk");
await writeFile(join(temporal, "fixture.js"), paquete.code);
const estilos = await Promise.all([
  "src/styles/tokens.css", "src/app/globals.css", "src/styles/components.css",
  "src/app/estudiante/estudiante.css",
].map((archivo) => readFile(join(repo, archivo), "utf8")));
const pagina = join(temporal, "fixture.html");
await writeFile(pagina, `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${estilos.join("\n")}</style><div id="raiz"></div><script src="fixture.js"></script></html>`);

const chrome = spawn(process.env.SPEC08_CHROME ?? "chrome", [
  "--headless", "--disable-gpu", "--no-first-run", "--disable-background-networking",
  "--remote-debugging-port=0", `--user-data-dir=${temporal}`, "about:blank",
], { stdio: "ignore", windowsHide: true });
let falloChrome;
chrome.on("error", (error) => { falloChrome = error; });
let socket;

async function hasta(consultar, mensaje) {
  const plazo = Date.now() + 10_000;
  while (Date.now() < plazo) {
    const resultado = await consultar();
    if (resultado) return resultado;
    await esperar(30);
  }
  throw new Error(mensaje);
}

try {
  const puerto = await hasta(async () => {
    if (falloChrome) throw falloChrome;
    return (await readFile(join(temporal, "DevToolsActivePort"), "utf8").catch(() => "")).split("\n")[0];
  }, "Chrome no abrió DevTools. Configura SPEC08_CHROME con su ruta.");
  const pestañas = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
  socket = new WebSocket(pestañas.find((pestaña) => pestaña.type === "page").webSocketDebuggerUrl);
  await new Promise((resolver, rechazar) => {
    socket.addEventListener("open", resolver, { once: true });
    socket.addEventListener("error", rechazar, { once: true });
  });
  let contador = 0;
  function cdp(method, params) {
    const id = ++contador;
    return new Promise((resolver, rechazar) => {
      const recibir = ({ data }) => {
        const mensaje = JSON.parse(data);
        if (mensaje.id !== id) return;
        socket.removeEventListener("message", recibir);
        if (mensaje.error) rechazar(new Error(mensaje.error.message));
        else resolver(mensaje.result);
      };
      socket.addEventListener("message", recibir);
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  const evaluar = async (expression) => {
    const respuesta = await cdp("Runtime.evaluate", { expression, returnByValue: true });
    if (respuesta.exceptionDetails) throw new Error(respuesta.result.description);
    return respuesta.result.value;
  };
  let errorRender;
  socket.addEventListener("message", ({ data }) => {
    const evento = JSON.parse(data);
    if (evento.method === "Runtime.exceptionThrown") {
      const error = evento.params.exceptionDetails;
      errorRender = error.exception?.description ?? error.text;
    }
  });
  await cdp("Runtime.enable");
  const texto = (valor) => evaluar(`document.body.innerText.toLowerCase().includes(${JSON.stringify(valor.toLowerCase())})`);
  const boton = (nombre) => `[...document.querySelectorAll('button')].find(b => b.textContent === ${JSON.stringify(nombre)})`;
  const clic = (nombre) => evaluar(`${boton(nombre)}.click()`);
  const letra = async (key, code, windowsVirtualKeyCode, modifiers = 0) => {
    const datos = { key, code, windowsVirtualKeyCode, modifiers };
    const pulsacion = key === "Enter" ? { type: "keyDown", text: "\r", unmodifiedText: "\r" } : { type: "rawKeyDown" };
    await cdp("Input.dispatchKeyEvent", { ...datos, ...pulsacion });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", ...datos });
  };
  const redimensionar = (width) =>
    cdp("Emulation.setDeviceMetricsOverride", { width, height: 740, deviceScaleFactor: 1, mobile: true });
  const sinDesborde = () => evaluar("document.documentElement.scrollWidth === document.documentElement.clientWidth");
  const cargar = async () => {
    errorRender = undefined;
    await cdp("Page.navigate", { url: pathToFileURL(pagina).href });
    await hasta(() => {
      if (errorRender) throw new Error(errorRender);
      return evaluar("document.querySelectorAll('input[type=checkbox]').length === 2");
    }, "No se renderizó el checklist.");
  };

  await redimensionar(320);
  await cargar();
  assert.equal(await sinDesborde(), true);
  assert.equal(await evaluar(`${boton("Guardar avance")}.getAttribute('aria-disabled')`), "true");
  assert.equal(await evaluar("document.querySelector('input[type=checkbox]').disabled"), true);
  await evaluar("document.querySelectorAll('input[type=checkbox]')[1].click()");
  await evaluar(`(() => {
    const campo = document.querySelector("textarea");
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(campo, "Comentario local");
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await hasta(() => texto("Cambios sin guardar"), "El cambio no quedó en el borrador.");
  await clic("Guardar avance");
  await hasta(() => evaluar("spec08.solicitudes.length === 1"), "No se envió la solicitud de guardado.");
  assert.equal(await texto("Avance guardado"), false);
  await evaluar("spec08.responder({estado:'conflicto'})");
  await hasta(() => texto("La tarea cambió."), "No se anunció el conflicto.");
  assert.equal(await texto("¡Tarea completada!"), false);
  assert.equal(await evaluar("document.querySelectorAll('.i2h-exito').length"), 0);
  assert.equal(await texto("Cambios sin guardar"), true);
  await evaluar(`spec08.cambiarLectura({estado:"consultada",base:{...spec08.base,observaciones:"Comentario de otro responsable"}})`);
  await clic("Consultar progreso guardado");
  await hasta(() => texto("Comentario de otro responsable"), "No se mostró el conflicto de observaciones.");
  assert.equal(await evaluar("document.querySelector('textarea').value"), "Comentario local");
  assert.equal(await evaluar(`${boton("Guardar avance")}.getAttribute('aria-disabled')`), "true");
  await clic("Usar mi borrador");
  await hasta(() => evaluar(`${boton("Guardar avance")}.getAttribute('aria-disabled') === null`), "El borrador compatible no pudo recuperarse.");
  await clic("Guardar avance");
  await hasta(() => evaluar("spec08.solicitudes.length === 2"), "No se reintentó el guardado.");
  assert.deepEqual(await evaluar("spec08.solicitudes[1].observaciones"), {
    esperado: "Comentario de otro responsable", valor: "Comentario local",
  });
  await evaluar(`spec08.guardados = [spec08.base.pasos[0], {...spec08.base.pasos[1], marcadoEn:spec08.marcadoEn, marcadoPor:'Ana', marcaPropia:true}];
    spec08.responder({estado:'guardada',progreso:{tareaId:spec08.tareaId,pasos:spec08.guardados,observaciones:'Comentario local',iniciadaEn:spec08.marcadoEn}})`);
  await hasta(() => texto("Avance guardado"), "No se anunció el guardado confirmado.");
  assert.equal(await texto("Cambios sin guardar"), false);
  assert.equal(await texto("Marcado por Ana"), true);
  assert.equal(await evaluar("document.querySelectorAll('.i2h-exito[role=status]').length"), 1);
  assert.equal(await evaluar("document.querySelectorAll('.i2h-confeti').length"), 0);
  for (const ancho of [320, 360, 390, 768, 1440]) {
    await redimensionar(ancho);
    assert.equal(await sinDesborde(), true);
    assert.equal(await evaluar(`document.querySelector('.i2h-exito').getBoundingClientRect().bottom <= ${boton("Confirmar tarea")}.getBoundingClientRect().top`), true);
  }
  await hasta(() => evaluar("!document.querySelector('.i2h-exito')"), "El aviso de avance no desapareció.");
  assert.equal(await evaluar("spec08.destinos.length"), 0);

  await redimensionar(360);
  assert.equal(await sinDesborde(), true);
  await evaluar(`${boton("Confirmar tarea")}.focus()`);
  assert.equal(await evaluar("document.activeElement.textContent"), "Confirmar tarea");
  await letra("Enter", "Enter", 13);
  await hasta(() => evaluar("document.querySelector('dialog').open"), "El diálogo no se abrió con Enter.");
  assert.equal(await sinDesborde(), true);
  await redimensionar(320);
  assert.equal(await sinDesborde(), true);
  assert.equal(await evaluar("document.activeElement.textContent"), "Volver");
  await letra("Tab", "Tab", 9);
  assert.equal(await evaluar("document.activeElement.textContent"), "Confirmar");
  await letra("Tab", "Tab", 9, 8);
  assert.equal(await evaluar("document.activeElement.textContent"), "Volver");
  await letra("Escape", "Escape", 27);
  assert.equal(await evaluar("document.querySelector('dialog').open"), false);
  assert.equal(await evaluar("document.activeElement.textContent"), "Confirmar tarea");

  await letra("Enter", "Enter", 13);
  assert.equal(await evaluar("document.querySelector('dialog').open"), true);
  await clic("Confirmar");
  await hasta(() => evaluar("spec08.solicitudes.length === 3"), "No se envió la confirmación.");
  assert.equal(await texto("¡Tarea completada!"), false);
  assert.equal(await evaluar("spec08.destinos.length"), 0);
  await evaluar(`spec08.responder({estado:'confirmada',terminadaEn:spec08.marcadoEn,
    progreso:{tareaId:spec08.tareaId,pasos:spec08.guardados,observaciones:'Comentario local',iniciadaEn:spec08.marcadoEn}})`);
  await hasta(() => texto("¡Tarea completada!"), "No se anunció el cierre confirmado.");
  assert.equal(await evaluar("document.querySelectorAll('input[type=checkbox]').length"), 0);
  assert.equal(await texto("Observaciones de ejecución: Comentario local"), true);

  assert.equal(await evaluar("document.querySelectorAll('.celebracion').length"), 1);
  await hasta(() => evaluar("spec08.destinos.length === 1"), "Falta redirección");
  assert.equal(await evaluar("spec08.destinos[0]"), "/estudiante");
  assert.equal(await texto("¡Tarea completada!"), false);
  await cargar();
  await evaluar("document.querySelectorAll('input[type=checkbox]')[1].click()");
  await hasta(() => texto("Cambios sin guardar"), "El segundo borrador no contiene cambios.");
  await clic("Guardar avance");
  await hasta(() => evaluar("spec08.solicitudes.length === 1"), "No se envió el borrador que vence.");
  await evaluar("spec08.responder({estado:'vencida_sin_inicio'})");
  await hasta(() => texto("La tarea venció antes de que se guardara el primer paso."), "No se explicó el vencimiento.");
  assert.equal(await texto("Borrador sin guardar"), true);
  assert.equal(await texto("Preparar el material · Marcar"), true);
  assert.equal(await evaluar("document.querySelectorAll('input[type=checkbox]').length"), 0);
  console.log("SPEC-08: guardado, conflicto y recuperación, confirmación, vencimiento, teclado y anchos 320/360 aprobados.");

  await evaluar(`(() => {
    const setIntervalReal = window.setInterval;
    window.setInterval = (fn, ms) => {
      if (ms === 60000) window.renovarBloqueo = fn;
      return setIntervalReal(fn, ms);
    };
    window.pestanaVisible = true;
    Object.defineProperty(document, "visibilityState", { get: () => pestanaVisible ? "visible" : "hidden" });
    montarAdmin();
  })()`);
  await hasta(() => evaluar(`${boton("Guardar tarea")}?.disabled === false`), "El editor no obtuvo el primer bloqueo.");
  await evaluar(`(() => {
    const campo = document.querySelector('[name="descripcion"]');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(campo, "Cambios sin guardar");
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  // Seis intervalos de un minuto simulados sin esperar con el navegador abierto.
  for (let minuto = 1; minuto <= 6; minuto++) {
    await evaluar("renovarBloqueo(); undefined");
    await hasta(() => evaluar(`admin.renovaciones.length === ${minuto}`), "No se renovó el bloqueo visible.");
  }
  await evaluar("pestanaVisible = false; renovarBloqueo(); undefined");
  assert.equal(await evaluar("admin.renovaciones.length"), 6);
  await clic("Guardar tarea");
  await hasta(() => evaluar("admin.envios[0]?.get('tokenBloqueo') === '1'"), "No se envió el bloqueo renovado.");
  await evaluar(`pestanaVisible = true; admin.perdido = true; document.dispatchEvent(new Event("visibilitychange"))`);
  await hasta(() => texto("Se perdió el bloqueo de edición"), "No se informó la pérdida del bloqueo.");
  assert.equal(await evaluar("document.querySelector('[name=descripcion]').value"), "Cambios sin guardar");
  assert.equal(await evaluar(`${boton("Guardar tarea")}.disabled`), true);
  await evaluar(`admin.perdido = false; admin.actual = {...admin.actual, descripcion: "Cambio de otro administrador"}`);
  await clic("Recuperar edición");
  await hasta(() => texto("La tarea cambió desde que abriste el editor"), "No se detectó la versión actual.");
  assert.equal(await evaluar("admin.envios.length"), 1);
  assert.equal(await evaluar("document.querySelector('[name=descripcion]').value"), "Cambios sin guardar");
  await clic("Cargar versión actual");
  assert.equal(await evaluar("document.querySelector('[name=descripcion]').value"), "Cambio de otro administrador");
  await evaluar("document.querySelector('summary').click()");
  assert.equal(await texto("Cambios sin guardar"), true);
  await clic("Cancelar");
  await hasta(() => evaluar("admin.destino === '/detalle'"), "Cancelar no volvió al detalle.");
  assert.deepEqual(await evaluar("admin.liberaciones"), ["2"]);
  console.log("S-17: renovación visible durante seis minutos simulados, pérdida, recuperación y cancelación aprobadas.");
} finally {
  socket?.close();
  chrome.kill();
}
