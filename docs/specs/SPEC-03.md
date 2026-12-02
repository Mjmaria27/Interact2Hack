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

## Correcciones tras la revisión de Carlos (2 de diciembre de 2026)
1. **`overflow-x: hidden` en `globals.css`:** se eliminó. Sin esa propiedad se repitió la medición a 320, 360, 390 y 1440 px en las 28 combinaciones, buscando además elementos cuyo borde derecho o izquierdo quedara fuera del viewport: **no hay desbordes reales**, así que la propiedad solo podía ocultar problemas futuros y no hizo falta corregir nada más. Salvedad: la detección no se validó con un caso de desborde provocado a propósito.
2. **`Checklist.tsx`:** un paso marcado sin autor informado ya no muestra «Sin marcar»: en la lista de solo lectura dice «Marcado» (sin inventar autor ni hora); «Sin marcar» queda solo para pasos no marcados. En la variante del estudiante la línea de autoría solo aparece si hay autor. La galería incluye ese caso.

### Pruebas de accesibilidad sobre el render real (Chrome headless, CDP)
| Prueba | Resultado |
|---|---|
| Teclado y foco (vista de tarea, 360 px) | Orden de Tab: «Saltar al contenido», navegación, casillas del estudiante, botones. Todo elemento enfocado muestra contorno sólido de 3 px lima. La casilla bloqueada se omite. Espacio marca la casilla. «Confirmar tarea» (`aria-disabled`) es enfocable y Enter no produce éxito. El checklist del administrador no contiene elementos enfocables. |
| Zoom 200 % equivalente a 1280 px (viewport de 640 px) | Sin desbordes en login, tarea y tablero |
| Zoom 200 % equivalente a 320 px (viewport de 160 px) | **Desborda**: los botones de la barra superior (`.i2h-acciones`) no caben junto al logotipo. No se corrigió por estar fuera de esta revisión; pendiente de decisión |
| Ajuste de tamaño de texto del sistema (`html {font-size: 200%}`) | **No escalaba** (tamaños en px). Corregido: ver «Escalado de texto» más abajo |
| Contraste del render (texto, 5 vistas; fondo compuesto con transparencias) | Todas las combinaciones de texto cumplen su mínimo (4,5:1; 3:1 desde 24 px). Bordes de control: mínimo 3,43:1 (≥ 3:1). Controles deshabilitados excluidos por estar exentos |

No se pudieron realizar: lector de pantalla, recorrido con Shift+Tab (solo Tab), zoom real del navegador (se emuló con el ancho del viewport), pruebas en dispositivos reales y en otros navegadores. Siguen sin declararse aprobados.

## Escalado de texto (DESIGN.md §6.5)
**Cambio:** todos los `font-size` pasan de px a `rem` conservando el tamaño visual original (13 px = 0,8125 rem, 14 px = 0,875 rem, 16 px = 1 rem, etc.). Big Shoulders usa `min(Nrem, N×1,3 px)`, de modo que escala con el texto del sistema pero crece como máximo 1,3 veces [BB]. Las dimensiones táctiles (48 px, 56 px), el espaciado y los iconos siguen en px. La barra superior (`.i2h-encabezado`) ahora puede envolver (`flex-wrap`): el escalado dejaba la galería con 4 px de desborde a 360 px.

**Comprobación real** (Chrome headless, 360 px, simulando el ajuste de texto del sistema con `html {font-size: X%}`):
| Texto | Resultado |
|---|---|
| 100 % | Tamaños idénticos a los originales (H1 44 px, etiqueta 14 px, cuerpo 16 px, botón 15 px); sin desbordes; sin controles < 48 px |
| 125 % | Escala (cuerpo 20 px, H1 55 px); sin desbordes |
| 200 % | Escala (cuerpo 32 px, etiqueta 28 px); H1 limitado a 57,2 px (1,3×); sin desbordes ni controles < 48 px en login, tarea y tablero; capturas revisadas: las filas y alertas crecen en altura sin cortes ni solapes apreciables (el contador «1 DE 3 PASOS» queda muy pegado a la barra por el interlineado de 0,95 de Big Shoulders) |

### Pendientes para SPEC-09 (pruebas manuales y desbordamiento a 160 px)
- **Desbordamiento a 160 px de ancho** (320 px de ancho de pantalla con zoom del 200 %): sigue habiendo desplazamiento horizontal. Medido: login 166 px, tarea 200 px, tablero 205 px y administración 294 px de ancho de contenido (chips `nowrap`, indicadores, tarjetas y palabras largas en Big Shoulders). WCAG 1.4.10 usa 320 px CSS como referencia; DESIGN.md fija 320 px como objetivo, por lo que 160 px queda como mejora pendiente.
- **Pruebas manuales no realizadas:** lector de pantalla (NVDA/VoiceOver), recorrido con Shift+Tab, zoom real del navegador (hasta ahora emulado), dispositivos reales (iOS/Android) y otros navegadores, y navegación con teclado en todas las pantallas definitivas.
- **Limitación del escalado de Big Shoulders al 130 %:** los títulos y cifras en Big Shoulders usan `min(Nrem, N×1,3 px)` (máximo 1,3× según el brand board [BB]). Con el texto del sistema al 200 % esos elementos solo crecen un 130 %, mientras Sora sí llega al 200 %. Es una decisión de marca, no un error de implementación, pero puede no cumplir de forma estricta el criterio de redimensionado de texto (WCAG 1.4.4). **Revisión pendiente en SPEC-09** (con lector de pantalla y zoom real): confirmar si basta o si hay que levantar el tope.
- **Hook Stop (SPEC-02), evidencia de ejecución automática: indirecta.** Al terminar dos turnos seguidos con cambios de código sin commit, el archivo `.claude/hooks/.last-pass` (que solo escribe el hook cuando lint y typecheck pasan) apareció (01:29:33) y se reescribió (01:32:56) sin que se ejecutara el script a mano. No se observó su salida (pasó en silencio) ni se vio un bloqueo en esos turnos. El único disparo con bloqueo observado directamente fue el de SPEC-02 (error provocado).
