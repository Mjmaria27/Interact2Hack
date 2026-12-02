# SPEC-02 · Configurar hook de revisión

**Issue:** #8 · **Rama:** `chore/spec-02-review-hook`

## Requisito académico (literal)
Única indicación disponible del profesor para el Avance 3: «Construida con specs desde el tablero, revisada por el hook y con PR». No hay documentación académica adicional, por lo que el tipo de hook y lo que revisa **no están especificados**.

## Interpretación técnica adoptada [decisión del equipo, no requisito del profesor]
«El hook» se interpreta como un **hook de Claude Code** (evento `Stop`) que revisa el trabajo del agente antes de darlo por terminado. No es un Git hook ni un workflow de GitHub Actions. Compatible con Claude Code 2.1.x (extensión de VS Code 2.1.332 instalada).

## Objetivo
Reducir el riesgo de que el agente termine una tarea dejando errores de lint o de tipos en el código sin commitear: el hook bloquea la finalización la primera vez y devuelve el error. No es un bloqueo absoluto: si el agente ya continuó tras un bloqueo (`stop_hook_active`), el hook lo deja finalizar para evitar bucles, aunque el error persista.

## Funcionamiento
- **Configuración:** `.claude/settings.json` registra el hook `Stop`; `.claude/hooks/review.mjs` (Node, sin dependencias) lo ejecuta.
- **Cuándo se ejecuta:** cada vez que el agente intenta finalizar su respuesta.
- **Qué decide:** consulta `git status`. Si solo hay cambios en `docs/`, `.claude/`, archivos `.md` u otros no relevantes, termina de inmediato sin revisar. Son relevantes: `src/`, `public/`, `*.ts`, `*.tsx`, `*.js`, `*.mjs`, `*.css`, `package.json`, `package-lock.json`, `tsconfig*` y las configuraciones de Next.js y ESLint.
- **Qué revisa:** `npm run lint` y `npm run typecheck`. No ejecuta `build`.
- **Resultado:** si ambos pasan, permite finalizar (exit 0). Si alguno falla, bloquea (exit 2) y devuelve el error al agente para que lo corrija.
- **Sin repeticiones ni bucles:** si el agente ya continuó tras un bloqueo (`stop_hook_active`), no vuelve a bloquear. Tras una revisión correcta guarda una huella de los archivos relevantes en `.claude/hooks/.last-pass` (ignorado por Git) y no repite la revisión mientras no cambien.

## Criterios de aceptación
1. Con solo cambios documentales o de configuración, el hook permite finalizar sin ejecutar lint ni typecheck.
2. Con un error de lint o de tipos en código relevante, el hook bloquea la primera finalización y muestra el error.
3. Con el código corregido, el hook permite finalizar.
4. Una segunda finalización sin cambios no repite la revisión.
5. Con `stop_hook_active`, el hook no bloquea de nuevo (sin bucles); por eso el bloqueo no es absoluto.
6. No se instalan dependencias; no se modifican PRD, DESIGN.md, brand board ni informes de diseño.

## Verificación realizada
Casos controlados ejecutando el script con la entrada del hook: solo configuración (exit 0); `stop_hook_active` (exit 0); archivo con `var` y tipo incorrecto (exit 2, con salida de lint y typecheck); archivo corregido (exit 0, huella guardada); repetición sin cambios (exit 0, sin volver a ejecutar). `npm run build` se ejecutó sin filtros y terminó con código de salida 0. Disparo real: ver «Verificación real del disparo» más abajo.

## Verificación real del disparo (2 de diciembre de 2026)
Realizada en una sesión de Claude Code (extensión de VS Code 2.1.332), sobre la rama `chore/spec-02-review-hook`, **sin ejecutar el script a mano**:
1. Se creó `src/app/hook-prueba-temporal.ts` con un error de tipos (cadena asignada a `number`) y un `var` sin usar.
2. Al intentar finalizar la respuesta, el hook `Stop` se disparó y **bloqueó la finalización**, devolviendo al agente la salida de `npm run lint` (error `no-var`) y de `npm run typecheck` (TS2322).
3. Se corrigió el archivo; `npm run lint` terminó con código 0 y `npm run typecheck`, con código 0 tras borrar `.next/` (ver observación).
4. Se eliminó el archivo temporal y `git status` quedó limpio.

No se verificó en esa sesión el segundo intento de finalización tras el bloqueo (`stop_hook_active`) ni la omisión por cambios solo documentales: esos casos siguen cubiertos solo por las pruebas controladas del script.

**Observación:** el typecheck del hook también falló por tipos obsoletos de `.next/` (generados al compilar otra rama, con páginas que ya no existían). `.next/` está ignorado por Git y se regenera; borrarlo resolvió el falso positivo. El hook puede dar falsos positivos con artefactos de compilación obsoletos.

## Limitaciones
- **Solo ve cambios sin commitear:** usa `git status`; el código relevante ya incluido en un commit no se revisa. Por eso la revisión debe ocurrir **antes del commit**: el agente debe terminar (y pasar el hook) antes de commitear, y quien commitee a mano debe ejecutar `npm run lint` y `npm run typecheck`.
- **No es un bloqueo absoluto:** tras un primer bloqueo, `stop_hook_active` permite finalizar aunque el error persista.
- **Solo automático y local:** actúa cuando el trabajo lo hace un agente de Claude Code con este repositorio abierto. No se ejecuta al editar a mano, ni en `git commit`, ni en GitHub.
- **Solo lint y tipos:** no ejecuta `build`, pruebas (aún no existen) ni valida la lógica o los requisitos.
- **No sustituye la revisión humana del PR**, que sigue siendo necesaria.
- **No revisa el diseño:** la conformidad visual con `DESIGN.md` (reglas D-xx) es revisión visual y manual.
- La huella ignora cambios en archivos no relevantes y un `npm install` que cambie versiones sin tocar `package-lock.json`.
- Cada miembro del equipo puede desactivarlo con `.claude/settings.local.json`, que no se versiona.

## Exclusiones
Sistema de diseño (SPEC-03), autenticación y base de datos (SPEC-04), funcionalidades (SPEC-05 a SPEC-08), CI y publicación (SPEC-09).
