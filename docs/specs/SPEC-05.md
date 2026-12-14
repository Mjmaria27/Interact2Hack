# SPEC-05 · Tablero del administrador

**Issue:** #11 (no accesible desde el agente por falta de `gh`; se usan los criterios del PRD v0.4) · **Rama:** `feat/spec-05-admin-dashboard` · **Depende de:** SPEC-03 (componentes), SPEC-04 (datos, RLS, permisos)

**Leyenda:** [REQ] requisito del PRD v0.4; [SUP] supuesto S-xx (provisional); [PROP] decisión técnica del equipo.

## Objetivo
Que el administrador vea al entrar el cumplimiento del staff: tareas agrupadas por estado, con lo vencido primero y lo por vencer destacado (M11, M12, CE4, CE5), leídas desde Supabase sin datos simulados.

## Alcance
- **Estados** (`src/domain/estado.ts`, puro y probado): precedencia de R35 (terminada → vencida → por vencer → en ejecución → sin asignar); vencida desde el instante exacto de la hora límite (R34); por vencer desde 30 minutos antes, incluido ese instante (R33, S-09; A-05 abierto). Los estados **no se guardan**: se calculan en cada lectura.
- **Agrupación y prioridad** (R37): vencidas → por vencer → en ejecución → sin asignar → terminadas; «por vencer» de la hora límite más cercana a la más lejana (S-25). Orden dentro de los demás grupos: por hora límite ascendente [PROP], porque el PRD no lo define.
- **Datos** (`src/server/tareas.ts`): `obtenerTablero` y `obtenerTarea` reciben el cliente de Supabase (con sesión del usuario, RLS vigente; no usan `service_role`) y devuelven tareas con responsables, pasos, avance y estado.
- **Tablero** (`/admin`): tarjeta señal con las tareas por vencer, marcadores «Vencidas» y «Por vencer» (alcance «En todas las tareas del tablero», R7, S-21), leyenda de estados plegable, un H2 con contador por grupo, tarjetas con hora, tiempo relativo, lugar, responsables o «Sin responsables» (R39, en cualquier estado), y avance. Sin botones primarios (D-10).
- **Detalle** (`/admin/tareas/[id]`): datos, estado, responsables, vencimiento (hora de Ecuador, S-18), observaciones, quién confirmó, avance y checklist **de solo lectura** (R47, S-27, D-13). La hora de cada paso no se muestra (S-20 provisional).
- **Estados de pantalla:** carga (`loading.tsx`), error de consulta (alerta con «Reintentar»), error inesperado (`error.tsx`), sin tareas (panel informativo) y tarea no encontrada.
- **Permisos:** `proxy.ts` (sin sesión → `/login`), `layout.tsx` de `/admin` (rol antes del stream, 307 real) y cada página (`requerirRol`); RLS decide qué filas se leen.

## Reglas del PRD aplicadas
R31–R35 (estados y precedencia), R36 (tablero como inicio del administrador), R37 (orden), R38 (alerta superior de lo por vencer), R39 (responsables y «Sin responsables»), R9 (RLS), R24 (quién marcó cada paso y quién confirmó), R47 (administradores sin acciones de ejecución).

## Criterios de aceptación
1. Cada tarea muestra el estado que dicta R35, también con casos límite (30 min exactos, hora límite exacta, sin responsables, terminada con hora límite pasada).
2. El tablero agrupa y ordena según R37 y destaca lo por vencer arriba.
3. El administrador y el super admin ven todas las tareas; el estudiante y quien no tiene sesión no acceden a `/admin` (redirección).
4. El detalle muestra el checklist sin elementos interactivos.
5. Existen estados de carga, error y vacío.
6. Sin desplazamiento horizontal a 360 y 1440 px.
7. `lint`, `typecheck`, `build` y pruebas con código 0.
8. No se modifica la vista del estudiante ni PRD, DESIGN.md o migraciones.

## Exclusiones
Crear, editar, eliminar y asignar tareas (SPEC-06); vista del estudiante (SPEC-07); checklist interactivo y confirmación (SPEC-08); actualización automática del tablero sin recargar (S3, Should, S-10); filtros (C3); diálogos y navegación inferior.

**Adenda SPEC-08.** La autorización para seguir trabajando después del límite se presenta por separado del estado. Sin confirmar, una tarea vencida sigue en «Vencidas» tanto si puede continuar como si está en solo lectura. Tras confirmar, se agrupa en «Terminadas» según R35. La lectura administrativa mostrará progreso y autoría registrados, incluso si el contador vuelve a cero, y distinguirá indicaciones del administrador de observaciones de ejecución. Véase el [contrato compartido](SPEC-08.md#contrato-compartido-con-spec-06).

## Resultados de verificación (2 de diciembre de 2026)
| Verificación | Resultado |
|---|---|
| Pruebas unitarias (`npm test`): umbrales de 30 min y de la hora límite, precedencia R35, agrupación y orden R37, formato en hora de Ecuador | 37 de 37 aprobadas |
| Pruebas reales con Supabase (`tests/integration/tablero.test.ts`): 7 tareas creadas con `crear_tarea` (vencida con y sin responsables, por vencer cerca y lejos —una sin responsables—, en ejecución, sin asignar y terminada con hora límite pasada) | 6 de 6 aprobadas: estado de cada una, agrupación y orden, responsables y avance, aislamiento del estudiante (R9), sin sesión no ve nada, detalle con autoría y RLS |
| Interfaz real (administrador demo, servidor de desarrollo): orden de los H2, indicadores, tarjeta señal, leyenda, «Sin responsables», enlaces al detalle, 0 botones primarios, detalle sin checkboxes | Correcto |
| Permisos en la interfaz | Administrador y super admin: 200; estudiante: 307 a `/estudiante` (también en el detalle); sin sesión: 307 a `/login` |
| Desplazamiento horizontal en `/admin` y detalle a 360 y 1440 px | Ninguno (capturas revisadas) |
| `lint`, `typecheck`, `build` | Código 0 |

### Limitaciones y observaciones
- **Sin actualización automática:** los estados se calculan al cargar la página; una tarea que cruza su umbral cambia de estado al recargar o navegar. La actualización sin recargar es S3 (Should, S-10) y queda fuera.
- **Estado HTTP del detalle inexistente:** devuelve 200 con la pantalla «Tarea no encontrada» (por el streaming de `loading.tsx`), no 404.
- **Datos de prueba:** las pruebas dejan tareas en el proyecto (las tareas con actividad, con responsables o terminadas no se pueden borrar, R17 y R19); por eso el tablero muestra varias tareas «Prueba…». Son datos de prueba.
- **No verificado de nuevo:** accesibilidad con lector de pantalla, teclado en estas pantallas, zoom y contraste del render del tablero (se usan los componentes ya verificados en SPEC-03); SPEC-09 las cubre.
- **Pendientes de diseño:** navegación (Tablero, Tareas, Usuarios, Cuenta) y «Ver las N» solo aparece con más de 3 tareas por vencer.
- **Escala:** el tablero carga todas las tareas en una consulta (sin paginación); adecuado para el tamaño previsto del evento, a revisar si crece.

## Rediseño de la composición (revisión visual del equipo)
**Crítica Impeccable** (dual-agent: A revisión de diseño, 24/40; B detector, 0 hallazgos en 19 archivos del tablero; solo se critica `/admin`). Problemas prioritarios: ancho desaprovechado y tarjetas altas (P1), el mismo dato repetido en alerta, indicadores y títulos (P1), falta de barra de acciones (P1), secciones con igual peso (P2) y formato de hora y «VENCE EN» difícil de leer (P2). No se guardó el snapshot en `.impeccable/critique/`.

**Cambios aplicados** (lógica de negocio, datos, migraciones, autenticación y vista del estudiante sin cambios):
- **Ancho:** contenedor de hasta 1760 px con márgenes de 64 px (16 px en celular); la cuadrícula se adapta con `auto-fill` (4 columnas a 1440 px, 1 en celular).
- **Encabezado:** barra superior con logotipo oficial, enlaces con punto lima en el activo (§5.8) y cierre de sesión a la derecha; título «Tablero» con la escala H2 de DESIGN.md (decisión [PROP]: DESIGN.md no define el H1 de pantallas operativas densas) y contexto («Miércoles, 2 de diciembre · N tareas en total»). Se reserva a la derecha del título el espacio de la acción secundaria «Crear tarea» (SPEC-06), sin botón inoperante.
- **Alerta por vencer integrada:** la tarjeta señal pasa a una franja horizontal (resumen a la izquierda y hasta 3 tareas en columnas); sigue siendo la única superficie morada de la vista (D-10) y conserva su contenido y accesibilidad.
- **Resumen:** franja con «Vencidas» y «Por vencer · 30 min o menos» en grande (franja de acento roja y ámbar, como en las tarjetas) y los otros tres estados como accesos compactos; cada celda enlaza a su sección. No añade métricas nuevas.
- **Prioridad de vencidas:** sus tarjetas llevan franja y tiempo relativo en rojo, y la sección y la de por vencer llevan un acento de color en el título.
- **Tarjetas densas** (`TarjetaTablero`): estado y vencimiento (hora y «Hoy», «Mañana» o fecha) arriba, título, tiempo relativo, lugar y responsables en una línea con elipsis, y avance. Se mantiene la mayúscula espaciada del tiempo relativo porque DESIGN.md §5.1 la define.
- **Leyenda de estados:** enlace plegable discreto, sin panel.
- **Componentes compartidos:** solo `TarjetaSenal` recibe una propiedad opcional `horizontal` (compatible con la galería); el resto son componentes nuevos en `src/components/admin/` y estilos añadidos al final de `components.css`. `TarjetaTarea`, `Indicador` y el encabezado general no se modificaron, para no afectar la vista del estudiante.
- **Pruebas:** 40 pruebas unitarias aprobadas (se añadió la etiqueta de día y el día completo).

**No incluido** (nuevas funciones, fuera de esta spec): filtros, búsqueda, vista de tabla densa, colapsar «Terminadas» y la barra inferior de pestañas para celular (§5.8).

## Criterios del issue #11 (comprobados con el PRD; el issue no es accesible)
| # | Criterio | Resultado |
|---|---|---|
| 1 | Cinco estados del PRD | Cumple: vencida, por vencer, en ejecución, sin asignar y terminada, comprobados con datos reales |
| 2 | Precedencia R35 | Cumple: pruebas unitarias y con Supabase (terminada con hora límite pasada, sin responsables por vencer o vencida) |
| 3 | Prioridad visual de vencidas | Cumple: primer grupo, franja y texto en rojo, marcador grande |
| 4 | «Sin responsables» independiente del estado | Cumple: visible en vencida, por vencer, en ejecución (con responsables), sin asignar |
| 5 | Progreso según pasos registrados | Cumple: contador y barra a partir de los pasos marcados guardados |
| 6 | Checklist de solo lectura | Cumple: sin checkboxes ni botones en el detalle |
| 7 | Actualización al consultar o recargar | Cumple: la página es dinámica; entre dos cargas del mismo tablero una tarea pasó de «Por vencer» a «Vencida» al cruzar su hora límite. No se actualiza sola sin recargar (S3) |
| 8 | Coherencia con DESIGN.md | Cumple con los ajustes documentados arriba (escala del título y tarjetas densas, ambos [PROP]) |
| 9 | Revisiones antes del PR | Lint, typecheck, build, 40 pruebas unitarias, 6 pruebas con Supabase real (antes del rediseño; la lógica no cambió) y revisión del hook Stop al terminar el turno |

### Verificación visual del rediseño
Chrome headless con sesión de administrador: sin desplazamiento horizontal en `/admin` y en el detalle a 320, 390 y 1440 px; capturas revisadas a 1440 y 390 px. Pendiente de SPEC-09: lector de pantalla, teclado y contraste del render en la nueva composición.

## Ajuste final de composición (decisión de diseño del equipo)
Sustituye en lo que se contradiga a «Rediseño de la composición»: dashboard compacto, interactivo y con revelación progresiva.

- **Cuatro columnas de resumen** (escritorio): «Requieren atención» (contiene **Vencidas** y **Por vencer** como dos indicadores independientes), «En ejecución», «Sin asignar» y «Terminadas». «Requieren atención» es solo una agrupación visual: los estados siguen siendo los cinco del PRD (R31) y no se añade ninguno. En móvil la columna de atención ocupa una fila (dos indicadores) y los otros tres otra, sin desplazamiento horizontal.
- **Indicadores desplegables** (`ResumenInteractivo`): cada indicador es un `<button>` nativo con `aria-expanded` y `aria-controls`; despliega u oculta su lista de tareas, que conserva el enlace al detalle. Solo hay una lista abierta a la vez; al cargar se abre **Vencidas** si existen (prioridad de R37) y, si no, el primer estado con tareas. Funciona con clic, Enter y Espacio; el foco visible es el anillo lima de 3 px (D-07).
- **Alerta por vencer compacta:** una sola fila de 64 px en escritorio (122 px en celular, con una tarea visible); sigue siendo la única superficie morada de la vista (D-10) y no aparece si no hay tareas por vencer.
- **Jerarquía tipográfica:** Big Shoulders solo en el título «Tablero», las cifras y la hora de las tarjetas; Sora en etiquetas, subtítulos de lista (sentence case, p. ej. «Vencidas (4)»), navegación y contenido. Tiempo relativo en minúsculas. Todos los tamaños en `rem` (el escalado de texto sigue activo); las cifras y títulos en Big Shoulders crecen como máximo 1,3×.
- **Indicadores unificados:** misma altura (98 px en escritorio, igual por fila en móvil), relleno, borde de 2 px, punto + icono + etiqueta, cifra y chevron; franja de acento de 4 px solo en Vencidas y Por vencer.
- **Esquina superior derecha:** el espacio a la derecha del título queda reservado para «Crear tarea» (SPEC-06), sin botón inoperante.
- **Navegación superior:** barra más baja (logotipo, «Tablero» con punto lima en el activo, «Mi cuenta» y «Cerrar sesión»); título y fecha en la misma línea y menos espacio vertical entre bloques.
- **Reutilización:** se reutilizan `TarjetaTablero`, `TarjetaSenal` (propiedad opcional `compacta`), `EstadoBadge`, `Progreso` e iconos; se añade `IconoChevron` y se elimina `ResumenEstados` (sustituido).

### Contraste con DESIGN.md (discrepancias; DESIGN.md no se modifica)
| Tema | DESIGN.md | Esta decisión |
|---|---|---|
| Marcadores del tablero (§5.7, CR-02) | Dos indicadores «Vencidas» y «Por vencer · 30 min o menos», sin métricas globales nuevas | Cinco indicadores (los de Vencidas y Por vencer más En ejecución, Sin asignar y Terminadas), que ya existían como contadores de grupo; «30 min o menos» pasa al título de la lista |
| Tarjeta señal (§5.7) | Ancho completo, relleno de 24 px, cifra de 40/56 px, hasta 3 tareas | Fila compacta (relleno de 8 × 16 px), cifra de 24 px, 1 tarea visible en celular |
| Grupos del tablero (§5.1) | Cada grupo lleva un H2 con el número de tareas, todos visibles | Solo se muestra una lista a la vez; el H2 con número está en cada lista y los contadores siempre visibles en los indicadores |
| Tiempo relativo (§5.1, [EQUIPO]) | Mayúsculas espaciadas | Minúsculas normales |
| Título de pantalla (§4.4) | H1 de 44/72 px | H1 de 32 px (escala H2), por ser una pantalla operativa densa |
| Navegación (§5.8) | Barra inferior de pestañas en celular | Barra superior también en celular (pendiente) |
Si el equipo adopta estas adaptaciones, DESIGN.md debe actualizarse en su propia tarea.

### Verificación (Chrome headless con sesión de administrador, datos reales)
- **Interacción** (1440 px): al cargar solo Vencidas está expandida; clic en Por vencer la expande y cierra Vencidas; segundo clic la oculta; Enter y Espacio alternan; el anillo de foco con Tab real es de 3 px lima con 2 px de separación; el orden de Tab recorre los cinco indicadores y luego las tarjetas del panel abierto.
- **Composición:** sin desplazamiento horizontal a 320, 390 y 1440 px; indicadores de igual altura por fila; alerta de 64 px en escritorio.
- **Datos de prueba:** para ver la alerta se añadieron dos tareas «Prueba SPEC-05 por vencer A/B»; no se renombró ni borró ninguna.
- No repetidas: auditorías generales ni pruebas de Supabase (la lógica no cambió). Pendiente de SPEC-09: lector de pantalla y contraste del render.

### Hook Stop (SPEC-02) en esta spec
Evidencia de ejecución automática: **indirecta**. Tras terminar el turno con cambios de código sin commit, `.claude/hooks/.last-pass` (que solo escribe el hook cuando lint y typecheck pasan) se actualizó a las 15:53:52 sin que se ejecutara el script a mano. No se observó la salida del hook (pasó en silencio) ni un bloqueo en esta spec.
