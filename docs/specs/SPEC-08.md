# SPEC-08 · Checklist y confirmación de tareas

> **Actualización de inicio.** Con la migración 05, la primera apertura válida del detalle también acredita el inicio compartido, incluso con cero marcas. Las reglas originales de primera marca siguen vigentes para clientes anteriores. Véase [aperturas, avisos y publicación](../diseno/pendientes-notificaciones/README.md).

**Issue:** [#14](https://github.com/Mjmaria27/Interact2Hack/issues/14) · **Rama:** `feat/spec-08-student-checklist` · **Dependencias:** SPEC-03, SPEC-04, SPEC-05, SPEC-06 y SPEC-07.

**Estado:** desarrollo validado en el commit `342bef9` del PR #26. El borrador está conectado a las operaciones de servidor de guardar y confirmar. La migración `20261202000004_ejecucion_estudiante.sql` se aplicó y verificó en Supabase local desechable y sigue pendiente en Supabase compartido. Sin el esquema de ejecución, los controles de escritura permanecen deshabilitados.

## Fuentes y alcance

- **Cliente:** en la demo pidió indicaciones administrativas opcionales y distinguió entre tareas vencidas iniciadas y sin iniciar. P-35 respalda que las vencidas siguen visibles.
- **Profesor:** precisó que, al vencer, solo se puede seguir guardando y confirmar si al menos un paso se marcó y guardó antes de la hora límite.
- **Equipo (María Paula y Carlos):** acordó el inicio persistente por tarea y compartido entre responsables vigentes, la conservación de un inicio válido al cambiar el plazo y la separación de los dos textos. Se mantiene la lectura de tareas terminadas.

Origen y trazabilidad en el [PRD v0.4 con adenda](../prd/PRD.md) (D1, R13, R22, R27, R29, R30, R34, R42, R43 y R46) y en el [seguimiento de la demo](../cliente/demo-2-dic.md#7-seguimiento-posterior-a-la-demo--spec-08).

## Contrato compartido con SPEC-06

| Situación de la tarea | Comportamiento esperado |
|---|---|
| Abierta y antes de la hora límite vigente | Un responsable actual puede guardar y confirmar según sus permisos. La primera marca efectiva guardada registra el inicio válido. Guardar solo observaciones o cambiar una casilla en el borrador no inicia la tarea. |
| En la hora límite exacta o después, con inicio válido | Un responsable actual puede continuar, aunque se hayan desmarcado todos los pasos. Para confirmar deben estar todos marcados en la base al finalizar el guardado. |
| En la hora límite exacta o después, sin inicio válido | El detalle sigue visible en solo lectura. Se rechazan guardar, confirmar y editar observaciones. |
| Cambio de fecha límite en una tarea sin inicio válido | La nueva fecha se utiliza para determinar si todavía es posible iniciar. Una extensión a una fecha futura permite iniciar dentro del nuevo plazo; un límite igual o anterior a la hora actual no lo permite. |
| Cambio de fecha límite en una tarea con inicio válido | El estado visible se recalcula con el plazo vigente. Se conserva el derecho a continuar, incluso si el nuevo límite queda antes del inicio registrado. |
| Reasignación permitida | Un responsable que se incorpora hereda la elegibilidad de la tarea. Quien pierde la asignación pierde el permiso de escritura. La autoría de pasos existentes se conserva y sigue rigiendo el desmarcado solo por su autor mientras esté asignado. |
| Terminada | Checklist y observaciones en solo lectura; no se modifican ni se reabren. |

`indicaciones_admin` contendrá las instrucciones opcionales que el administrador incluye al crear la tarea. `observaciones` conserva los comentarios del estudiante sobre la ejecución y sus valores existentes. Ambos textos se presentan con etiquetas propias. Omitir un campo al actualizar conserva su valor; el borrado explícito de observaciones debe distinguirse de la omisión. La posibilidad de editar indicaciones administrativas después de crear la tarea queda por definir.

## Persistencia y concurrencia previstas

- Propuesta de persistencia: registrar `iniciada_en` con una hora de la base de datos, en la misma transacción que la primera transición real de un paso sin marcar a marcado y dentro del plazo vigente. El registro es inmutable para las operaciones ordinarias. Puede conservarse también el vencimiento bajo el cual se acreditó el inicio para fines de trazabilidad. La elegibilidad posterior se basa en el inicio validado al registrarlo y se conserva ante cambios de plazo.
- Guardar y confirmar son operaciones separadas. Ambas obtienen primero un bloqueo compartido sobre el perfil vigente y luego exclusión sobre la tarea, sin esperar si la tarea está ocupada. Tras el bloqueo se comprueban la asignación, la autoría y las versiones esperadas. La primera marca usa la hora de PostgreSQL escrita por el trigger de pasos. Esa misma hora se compara con el plazo y se copia a `iniciada_en`. Si la marca se escribe en el instante exacto del límite o más tarde, se revierte la operación. Si el envío no acredita un inicio y la tarea aún carece de uno, se comprueba el plazo de nuevo antes de persistir las observaciones o el cierre.
- Aplicar solo los cambios de pasos y observaciones enviados. Guardar deja la tarea abierta. Confirmar aplica los cambios finales y valida todos los pasos persistidos antes de cerrar. Un rechazo revierte el conjunto, incluido un posible registro de inicio. La base debe impedir que las escrituras directas autenticadas eludan estas garantías.
- La interfaz conserva el borrador mientras se recupera de un fallo. Tras un conflicto o una respuesta incierta, «Consultar progreso guardado» relee el estado sin abandonar la pantalla. Conserva los cambios compatibles, pide revisar los pasos que ya cambiaron y exige elegir el texto ante un conflicto de observaciones. Una respuesta exitosa de escritura actualiza la base con el progreso persistido y permite anunciar el guardado o la confirmación. El tablero usa R31–R35 y refleja el progreso real, incluso si vuelve a cero.
- La gestión ordinaria de perfiles conserva las políticas RLS de SPEC-04 y los permisos sobre nombre, correo, rol, disponibilidad y baja. La API con los roles `anon` y `authenticated` carece de permiso para asignar o modificar `auth_id`. La provisión privilegiada de cuentas de SPEC-04 conserva su acceso, igual que la desvinculación por la clave foránea al eliminar una cuenta de Auth. Cualquier futura provisión desde la interfaz administrativa deberá usar un flujo de vinculación autorizado que verifique la cuenta en Auth.

## Tareas históricas

Conservar las autorías, las observaciones y `tiene_actividad`. Ese indicador registra actividad pero carece de hora, y las marcas deshechas ya no conservan `marcado_en`. Una marca superviviente puede demostrar que **ese paso** estaba guardado a tiempo si se dispone de un plazo contemporáneo verificable, pero no necesariamente acredita la fecha de la primera marca. La fecha actual de vencimiento tampoco demuestra cuál regía en aquel momento si hubo cambios sin historial.

La propuesta conservadora es distinguir **inicio histórico no verificable** de **ausencia de inicio**. Conservar visibles los datos, omitir cualquier fecha inferida y mantener en solo lectura las vencidas cuyo inicio no pueda acreditarse hasta que exista una política de revisión acordada. Si se reconoce un inicio mediante evidencia verificable, registrar su procedencia y la decisión de revisión. El equipo debe acordar qué evidencia admite, quién revisa y cómo se representa esa acreditación si se conoce la elegibilidad pero se desconoce la fecha exacta del primer guardado.

## Verificación prevista

- Unitarias: cambios de pasos y observaciones, permisos, antes del límite y en el límite exacto, inicio válido tras adelantar la fecha y tratamiento de la evidencia histórica insuficiente.
- Integración aislada: primera marca y rollback, dos responsables concurrentes, pérdida de asignación, cambios de plazo durante el guardado, rechazo de escrituras directas y cierre sin cambios parciales. Probar guardar antes del límite, desmarcar todos los pasos propios después de vencer, comprobar que el inicio permanece y completar y confirmar de nuevo. Verificar que el tablero sigue agrupando por R35 y presenta por separado los dos tipos de texto.

### Resultados de la validación final

- **Pruebas automatizadas:** 154 unitarias, 13 casos de integración SPEC-08 y 27 pruebas de regresión aprobadas. También pasaron TypeScript, ESLint y la [regresión SQL de permisos y límites](../../tests/sql/spec-08-permisos-y-plazo.sql). La [suite de integración](../../tests/integration/SPEC-08.md) se ejecutó en un Supabase local desechable con las migraciones 01–04.
- **Chrome con respuestas ficticias:** la [prueba de interacción](../../tests/browser/spec08-interaccion.mjs) verificó el borrador, la recuperación ante conflictos, el diálogo de confirmación y la navegación por teclado a 320 y 360 px. Se ejecuta con `node tests/browser/spec08-interaccion.mjs` y `SPEC08_CHROME` apuntando al ejecutable.
- **Demo de extremo a extremo en Chrome:** el 13 de diciembre de 2026 se probó Next.js conectado a Supabase local con dos cuentas ficticias. El administrador inició sesión, creó una tarea con pasos e indicaciones y la asignó al estudiante. El estudiante inició sesión, abrió su asignación, marcó los pasos y guardó una observación. Tras recargar, las marcas y el texto seguían guardados. Después confirmó la tarea, que quedó en solo lectura. El administrador comprobó que aparecía en «Terminadas» y que el detalle mostraba las indicaciones y la observación por separado.

### Dependencia de despliegue con SPEC-06

El guardado de SPEC-06 llama a `actualizar_tarea_admin`. La RPC valida sesión, rol, token de la apertura, vigencia de R18 y tarea abierta. Toma perfiles por ID y luego tarea y bloqueo de edición, y conserva el avance existente. Una colisión rechaza el envío para reintentar la operación completa. Guardar y confirmar del estudiante solo compiten por los bloqueos de fila durante la escritura. La creación usa `crear_tarea_con_indicaciones`, que añade las instrucciones administrativas dentro de la transacción. La adenda de [SPEC-06](SPEC-06.md#adenda-de-coordinación-con-spec-08) documenta la renovación y la recuperación del editor.

Antes de aplicar la migración 04 en Supabase compartido, se requiere un respaldo real restaurado y verificado en un entorno aislado. Sobre esa copia se debe ensayar la migración y comprobar la integridad de los datos, los permisos y el flujo de ambos roles. La aplicación de la migración debe coordinarse con la actualización de la aplicación por el cambio de RPC y permisos de SPEC-06. El despliegue y las pruebas de humo posteriores siguen pendientes.
