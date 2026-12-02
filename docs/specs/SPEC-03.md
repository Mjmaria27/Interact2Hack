# SPEC-03 · Implementar sistema de diseño

**Issue:** #9 · **Rama:** `feat/spec-03-design-system` · **Depende de:** SPEC-01, DOC-03 (DESIGN.md sincronizado con el PRD v0.4, PR #18) · **Fuente de verdad visual:** `DESIGN.md`

**Leyenda:** [DESIGN] decisión de `DESIGN.md`; [PROP] decisión técnica del equipo. Esta spec no introduce decisiones visuales nuevas: implementa las de `DESIGN.md`.

## Objetivo
Traducir `DESIGN.md` a tokens CSS y componentes React reutilizables para que SPEC-05 a SPEC-08 construyan las pantallas sin inventar estilos, y aplicarlos a las interfaces provisionales de SPEC-04.

## Alcance
- **Tokens** (`src/styles/tokens.css`): copia literal de §4.7 (color, tipografía, espaciado base 4, forma, interacción, movimiento).
- **Base** (`src/app/globals.css`): fondo negro, escala tipográfica (H1–H3 en Big Shoulders mayúsculas, cuerpo en Sora), foco visible lima, enlace «Saltar al contenido», `prefers-reduced-motion`.
- **Fuentes** (`next/font/google`, autoalojadas en el build): Sora 400 y 600; Big Shoulders con `opsz` 72 (ver limitaciones).
- **Componentes** (`src/components/ui/`, estilos en `src/styles/components.css`): `Boton`/`BotonEnlace`/`BotonEnvio` (§5.5), `Campo`/`AreaTexto`/`CampoContrasena` (§5.4), `TarjetaTarea` (§5.1), `EstadoBadge` (§5.3), `ChecklistEstudiante`/`ChecklistLectura` (§5.2), `Alerta`/`AvisoExito` (§5.6), `TarjetaSenal`/`Indicador` (§5.7), `Progreso` (§5.10), `Encabezado` con el logotipo (§3.2), iconos decorativos.
- **Logotipo:** `public/brand/interact2hack-logo.png`, extraído literalmente (sin edición) del brand board oficial `Interact2Hack-Brandboard.html`; ancho mínimo 96 px. Los archivos independientes siguen pendientes de A-12.
- **Aplicación a SPEC-04:** `/login`, `/cuenta`, `/admin` y `/estudiante` usan el sistema de diseño sin cambiar autenticación, permisos, acciones ni rutas.
- **Galería de verificación** `/diseno?vista=tablero|tarea|formularios`: solo en desarrollo (404 en producción) y con sesión iniciada. Cada vista respeta D-10 (una sola superficie señal).
- Tipo `EstadoTarea` en `src/domain/tipos.ts` (los cinco estados de R31); sin lógica de cálculo.

## Reglas de diseño aplicadas
Marca [BB] sin cambios (D-01); radio 0 salvo puntos de estado (D-02); áreas táctiles de 48 px y filas de checklist de 56 px (D-05, D-06); foco visible (D-07); cinco estados con punto, icono y texto (D-08, D-09); lima solo en los usos de §4.1 (D-11); «Confirmar tarea» deshabilitada con `aria-disabled` y motivo visible (D-12, D-20); checklist del administrador sin elementos enfocables (D-13); «Sin responsables» siempre visible (D-14); errores con icono y texto (D-15); espaciado en múltiplos de 4 (D-21); Big Shoulders en mayúsculas y desde 24 px (D-22).

## Criterios de aceptación
1. Los valores de `tokens.css` coinciden con DESIGN.md §4.7 y los cinco tokens de marca con el brand board.
2. Existen todos los componentes del alcance, con los estados normal, hover, pulsado, foco, deshabilitado y cargando donde aplican.
3. Sin desplazamiento horizontal a 320, 360, 390 y 1440 px en las pantallas existentes y en la galería.
4. Ningún control táctil por debajo de 48 px de alto ni ancho, ninguna fila de checklist por debajo de 56 px, ningún texto por debajo de 13 px, ningún radio distinto de 0 salvo los puntos de estado.
5. Las pantallas de SPEC-04 conservan su comportamiento (login, protección por rol, cierre de sesión).
6. `lint`, `typecheck` y `build` terminan con código 0.
7. No se modifican `DESIGN.md`, el PRD, el brand board, las migraciones ni los informes de Impeccable.

## Exclusiones
Tablero real y lógica de estados (SPEC-05), formularios de tareas conectados (SPEC-06), vista del estudiante (SPEC-07), guardado y confirmación del checklist (SPEC-08), diálogos de confirmación y barra de navegación inferior (se implementan con las pantallas que los usan), animaciones de entrada (§6.6), CI y publicación (SPEC-09).

## Resultados de verificación (2 de diciembre de 2026)
Verificación **real** con Chrome headless (CDP), servidor de desarrollo local y las cuentas demo, a 320, 360, 390 y 1440 px, sobre `/login`, `/cuenta`, `/admin`, `/estudiante` y las tres vistas de `/diseno` (28 combinaciones), con inspección visual de capturas:

| Comprobación | Resultado |
|---|---|
| Desplazamiento horizontal (D-18) | Ninguno en las 28 combinaciones |
| Controles táctiles < 48 px (D-05) | Ninguno |
| Filas de checklist (D-06) | Mínimo 56 px (a 1440 px) y 64–89 px en celular |
| Texto < 13 px | Ninguno |
| Radios ≠ 0 (D-02) | Ninguno (salvo los puntos de estado) |
| Auditoría del CSS: espaciado (D-21), lima (D-11), mayúsculas de Big Shoulders (D-22), tokens de marca (D-01) | Cumple |
| `npm run lint`, `typecheck`, `build` | Código 0 |

### Limitaciones y pendientes
- **No verificado:** lector de pantalla, navegación completa con teclado, zoom al 200 %, dispositivos reales y contraste calculado sobre el renderizado (se usan las combinaciones ya calculadas en DESIGN.md §4.3). D-07 y D-19 requieren pruebas manuales; el foco visible se implementó pero no se recorrió con Tab en todas las pantallas.
- **Tipografía:** Google Fonts publica «Big Shoulders Display» como «Big Shoulders» (variable, eje `opsz`). Se usa `opsz` 72 como equivalente del corte Display; no se comparó glifo a glifo con el brand board. Se carga la fuente variable completa, no solo los pesos 700 y 900.
- **Logotipo:** imagen literal del brand board, servida sin optimizar. A-12 sigue abierto.
- **Iconos:** dibujados por el equipo con trazo de 2 px (el brand board no define un set de iconos de interfaz); son propuesta [PROP].
- **Pendiente de otras specs:** diálogos (§5.9), barra de navegación (§5.8), aviso «Sin conexión», animaciones de entrada.
- **Colores de estado y usos del lima** siguen provisionales (SD-02, A-10).
