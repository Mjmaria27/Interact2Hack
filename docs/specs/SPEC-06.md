# SPEC-06 · Crear y asignar tareas

**Issue:** #12 (no accesible desde el agente por falta de `gh`; se usan el PRD v0.4 y la descripción de la tarea) · **Rama:** `feat/spec-06-task-management` · **Depende de:** SPEC-03 (componentes), SPEC-04 (datos, RLS, bloqueos), SPEC-05 (tablero)

**Leyenda:** [REQ] requisito del PRD v0.4; [SUP] supuesto S-xx (provisional); [PROP] decisión técnica o de diseño del equipo.

## Objetivo
Que el administrador cree tareas, las asigne a estudiantes activos, las edite y reasigne, y elimine las que el PRD permite, con la sesión del usuario (RLS) y sin `service_role`.

## Alcance
- **«+ Crear tarea»:** acción secundaria en la esquina superior derecha del tablero (sin botones primarios en el tablero, D-10).
- **Crear** (`/admin/tareas/nueva`): descripción, lugar, vencimiento, checklist y responsables (opcionales, S-23). Usa la función SQL `crear_tarea` (una transacción: tarea, pasos y responsables).
- **Editar y reasignar** (`/admin/tareas/[id]/editar`): datos, pasos no marcados (editar, quitar, añadir) y responsables (R22). Adquiere el bloqueo de edición al abrir y al guardar (R18, S-17) y lo libera al terminar.
- **Eliminar** (detalle): botón con diálogo de confirmación (§5.9) solo cuando la tarea cumple R17 (sin responsables, sin actividad registrada y no terminada); si no, se explica el motivo en texto. La base de datos vuelve a comprobarlo.
- **Validación en la interfaz y en el servidor:** el mismo esquema (`src/domain/tarea-form.ts`, zod) valida al enviar en el navegador y otra vez en la acción del servidor; la base de datos impone las reglas definitivas (S-34, S-35, R17, R18, R19, R20, R22, R29).
- **Mensajes:** resumen de errores con foco y enlaces a cada campo, error por campo con icono (D-15), aviso de éxito de 4 s tras completarse («Tarea creada», «Tarea guardada», «Tarea eliminada») y errores de guardado claros (bloqueo de otro administrador, tarea terminada, permisos).
- **El tablero se actualiza** tras guardar: las acciones revalidan `/admin` y redirigen con el aviso.
- Estudiantes asignables: solo perfiles con rol estudiante y sin baja (R20); los marcados «no disponibles» se muestran con esa etiqueta (R11, S1 es Should) y siguen siendo asignables.

## Decisiones y contradicciones con la descripción de la tarea (informadas, no modificadas)
1. **«Título»:** el PRD (R13) define descripción, lugar, vencimiento y checklist; no hay «título». El esquema (SPEC-04) tiene solo `descripcion`, que el tablero muestra como título. El campo se llama **Descripción** y se aclara que es el título visible [PROP].
2. **«Observaciones» al crear:** en el PRD las observaciones las escribe el **estudiante** al completar la tarea (R27), y la base de datos prohíbe que un administrador las escriba (R47, R28b). No se incluyen en el formulario. Si el equipo las quiere al crear, hace falta una decisión de producto y un cambio de migración; no se tocó.
3. **Vencimiento pasado:** el PRD no define si se puede crear una tarea ya vencida (A-06 abierto). Se permite y se avisa en el formulario («aparecerá como vencida»); no se inventa una restricción.
4. **Edición del checklist con actividad:** A-02 (¿puede el administrador cambiar pasos de una tarea ya empezada?) sigue abierto. Se permite editar o quitar solo pasos **no marcados**; los marcados se conservan intactos (R46). La base de datos ya lo impone.
5. **Atomicidad de la edición:** actualizar datos, pasos y responsables son operaciones consecutivas, no una única transacción (no se añadieron migraciones). Si una falla, las anteriores quedan guardadas y se informa; cada paso respeta las reglas por separado.
6. **Bloqueo de edición:** se libera al guardar; si se abandona la pantalla, caduca a los 5 minutos [PROP de SPEC-04].
7. **Hora:** se interpreta y muestra en hora de Ecuador, UTC−5 sin horario de verano (S-18).

## Criterios de aceptación
1. El administrador y el super admin crean tareas con los campos del PRD; la tarea aparece en el tablero con el estado correcto (R35).
2. Se pueden asignar solo estudiantes activos; una tarea puede guardarse sin responsables.
3. Descripción, lugar, vencimiento y al menos un paso son obligatorios, en la interfaz y en el servidor.
4. Un estudiante no puede crear, editar ni eliminar tareas.
5. Dos administradores no editan la misma tarea a la vez; una tarea terminada no se edita.
6. Solo se elimina una tarea sin responsables, sin actividad registrada y no terminada.
7. El tablero y la vista del estudiante reflejan las asignaciones.
8. Sin desplazamiento horizontal a 320, 390 y 1440 px.
9. `lint`, `typecheck`, `build` y pruebas con código 0; no se usa `service_role`; no se modifican `DESIGN.md`, el brand board ni las migraciones; la vista del estudiante no se toca.

## Exclusiones
Gestión de usuarios (M3), disponibilidad del staff (S1), vista del estudiante (SPEC-07), checklist y confirmación del estudiante (SPEC-08), actualización automática del tablero (S3), filtros (C3), adjuntos (C1, C4), reordenar pasos, y cambios de migraciones.

## Adenda de coordinación con SPEC-08

La entrega original descrita arriba precede a los acuerdos de SPEC-08. Para la siguiente etapa rige el [contrato compartido de ejecución](SPEC-08.md#contrato-compartido-con-spec-06):

- Al crear, el administrador puede escribir indicaciones opcionales de hasta 1000 caracteres. `crear_tarea_con_indicaciones` las guarda con la tarea, los pasos y las asignaciones. `crear_tarea` conserva su firma para las llamadas existentes. El formulario administrativo no escribe `observaciones`, campo reservado al estudiante. Las indicaciones se muestran en el detalle; su edición posterior queda por decidir.
- Una edición de fecha límite modifica la ventana para establecer un inicio nuevo y el estado calculado con R35. Si la tarea ya empezó válidamente, el cambio conserva la elegibilidad para continuar.
- El bloqueo R18 dura cinco minutos por apertura y usa un token opaco ligado a la tarea y al perfil. El editor visible lo renueva cada minuto y vuelve a comprobarlo al regresar a la pestaña. Cancelar intenta liberarlo. El cierre abrupto deja que caduque. Otra pestaña de la misma cuenta necesita su propio bloqueo.
- La adquisición carga de nuevo la tarea. Si el bloqueo se pierde, el formulario conserva el borrador. Recuperar la edición no guarda cambios. Si cambió la tarea, se carga la versión actual y se conserva el borrador anterior como referencia para reaplicar cambios manualmente.
- `actualizar_tarea_admin` bloquea perfiles, tarea y fila R18, valida token, propietario y caducidad con el reloj de PostgreSQL, y guarda datos, plazo, checklist y asignaciones en una transacción. Libera el bloqueo tras el éxito. Los pasos marcados conservan ID, posición, texto y autoría aunque el formulario sea anterior al marcado. Guardar y Confirmar del estudiante no necesitan el bloqueo de edición R18.
- La migración revoca las escrituras directas de creación y edición de tareas, pasos y asignaciones de la API ordinaria. Conserva la eliminación administrativa de tareas bajo R17/R19. Al reasignar se conserva el inicio válido y el estudiante incorporado puede continuar mientras siga asignado.

Estos cambios están en la migración de SPEC-08. Las pruebas presentadas más abajo corresponden a la entrega original. La regresión actual se ejecuta con el [lanzador de SPEC-08](../../tests/integration/SPEC-08.md).

## Resultados de verificación (2 de diciembre de 2026)
| Verificación | Resultado |
|---|---|
| Pruebas unitarias (`npm test`): validación (obligatorios, límites, pasos vacíos, responsables, fechas inexistentes, vencimiento pasado permitido) y conversión de hora de Ecuador | 52 de 52 aprobadas |
| Pruebas reales con Supabase (`tests/integration/gestion-tareas.test.ts`) | 11 de 11 aprobadas: lista solo estudiantes activos; crear con responsables y verla en el tablero (`en ejecución`, nombres, 3 pasos) y en la vista del estudiante; crear sin responsables (`sin asignar`) y con vencimiento pasado (`vencida`); un estudiante no crea, edita ni elimina; sin pasos se rechaza (S-34); editar datos, checklist y reasignar con liberación del bloqueo; bloqueo de otro administrador; pasos marcados intactos y actividad que impide eliminar tras retirar responsables (R17, D1); eliminar solo lo permitido; tarea terminada no editable ni eliminable (R19, R29); limpieza de las tareas de prueba eliminables |
| Flujo completo en el navegador (Chrome headless, sesión de administrador): botón «+ Crear tarea» en la esquina superior derecha; formulario con tres secciones y un solo botón primario; enviar vacío → resumen de errores con foco; llenar y crear → redirección con aviso y tarea en el tablero; detalle con «Editar» y motivo de por qué no se puede eliminar; editar (valores cargados), cambiar el lugar y retirar responsables → «Tarea guardada»; diálogo de eliminación con foco en «Cancelar» → «Tarea eliminada» | Correcto (la tarea queda eliminada en la base de datos; la comprobación de ausencia en pantalla confundía el payload interno de Next.js con contenido visible) |
| Formulario y tablero a 320, 390 y 1440 px | Sin desplazamiento horizontal; botón «+ Crear tarea» presente |
| `lint`, `typecheck`, `build` | Código 0 |

### Limitaciones
- **Validación del servidor:** se verificó con el esquema compartido (pruebas unitarias) y con la base de datos real, pero la acción del servidor no se invocó directamente con datos manipulados desde fuera del formulario.
- **Sin JavaScript** el formulario no funciona (la validación y el envío son del cliente).
- **Un solo envío por edición:** no hay resolución de conflictos si el bloqueo caduca y otro administrador edita antes de guardar; en ese caso la base de datos rechaza el guardado y se informa.
- **Pendiente para SPEC-09:** lector de pantalla, teclado completo en el formulario y contraste del render; dispositivos reales.
- **Datos de prueba:** las pruebas con Supabase eliminan las tareas que crean cuando R17 lo permite; las que quedan con responsables, actividad o terminadas son datos de prueba.
- **Pendiente técnico para SPEC-09: edición no atómica.** Actualizar datos, checklist y responsables son operaciones consecutivas. La solución prevista es una función SQL transaccional `actualizar_tarea` (nueva migración, con revisión del equipo); no se modificó ninguna migración en esta spec.
- **Hook Stop (SPEC-02), evidencia indirecta:** `.claude/hooks/.last-pass` se actualizó el 2 de diciembre a las 16:26, al terminar el turno de SPEC-06 con cambios de código sin commit, sin que se ejecutara el script a mano. No se observó la salida del hook ni un bloqueo en esta spec; no se presenta como evidencia directa.
