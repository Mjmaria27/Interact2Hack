# Tareas pendientes y notificaciones

## Qué cambia en SPEC-08

La fase se calcula a partir de datos persistidos. Una tarea sin responsables sigue sin asignar. Una asignada sin inicio ni actividad está pendiente. La primera apertura del detalle en una pestaña visible antes del límite registra la hora de PostgreSQL y el perfil autenticado. Una petición GET, la precarga y «Marcar como leída» no inician la tarea. Abrir no marca pasos ni confirma.

El inicio es común a los responsables vigentes. Si dos abren a la vez, la segunda transacción vuelve a comprobar su asignación tras el bloqueo y conserva el inicio original. Cada persona tiene un aviso independiente. La primera apertura válida permite continuar tras vencer incluso con cero marcas, a diferencia del requisito anterior de guardar una primera marca. La RPC anterior conserva esa vía de inicio para clientes antiguos.

Terminada, Vencida y Por vencer (últimos 30 minutos) conservan prioridad en los contadores. La tarjeta por vencer también señala su fase. El inicio no se modifica al cambiar de responsables o de plazo. Sin inicio válido, abrir una vencida permite la consulta en solo lectura. Una tarea histórica con actividad sin fecha verificable no recibe una fecha inventada al abrirse. Se conserva la protección de SPEC-08 para el vencimiento. Los registros antiguos con fecha mantienen su fecha y quedan sin autor de inicio retroactivo.

## Persistencia y seguridad

La [migración 05](../../../supabase/migrations/20261214000005_aperturas_notificaciones.sql) añade iniciada_por y avisos_asignacion sin reescribir tareas. Un trigger crea un aviso por nueva asignación dentro de la transacción. No se notifican asignaciones previas a la migración. Editar sin cambiar responsables conserva la lectura. Retirar la asignación retira su aviso por clave foránea. Reasignar crea uno nuevo. El título se consulta desde la tarea vigente.

RLS limita la lectura al perfil estudiante destinatario. No hay escritura directa para el cliente. Las funciones usan la sesión, permisos explícitos y rutas de búsqueda restringidas. La apertura y la lectura del aviso propio son atómicas. El administrador ve el primer inicio en hora de Guayaquil.

Se actualizan las vistas visibles cada 20 segundos y al recuperar visibilidad o conexión. No se envían notificaciones del sistema. En grupos grandes conviene medir la carga de las consultas y paginar antes de alcanzar el límite de filas configurado en Supabase.

## Validación aislada

- Pasaron ESLint, TypeScript, build de producción, 158 pruebas unitarias y 46 pruebas de integración y regresión. El build advierte sobre la fuente de respaldo Big Shoulders.
- Con Docker y Supabase CLI locales, ejecutar `node tests/integration/ejecutar-spec08-local.mjs` desde la raíz. Crea un entorno temporal, introduce la tarea histórica antes de 04 y prueba 04 y 05. Incluye comprobaciones SQL, concurrencia, RLS, lectura independiente, revocación, plazos y cierre. Las instancias de prueba son temporales.
- Chrome con respuestas controladas aprobó SPEC-08 y S-17. En WebKit por HTTPS local se creó y asignó una tarea con el estudiante conectado. La campana pasó de 18 a 19 sin recargar y conservó el aviso en otra sesión. Abrir desde el aviso devolvió el contador a 18, registró el inicio y mantuvo cero pasos marcados. Se verificaron el guardado tras recargar, la confirmación, el filtro Terminadas y la lectura manual de otro aviso.
- Se revisaron anchos de 320, 360, 390, 768 y 1440 px sin detectar desbordamiento horizontal ni errores de hidratación. Falta Safari en un iPhone físico. Las capturas usan datos locales ficticios.

## Publicación coordinada pendiente de autorización

1. Revisar el PR y confirmar el proyecto de destino, las migraciones 01–04 y un respaldo recuperable. Evitar despliegues automáticos de código antes del cambio SQL.
2. Aplicar únicamente 05 con el procedimiento de migraciones autorizado. Verificar tabla, RLS, permisos y funciones en el proyecto previsto. Si falla, detener la publicación.
3. Integrar y publicar el commit revisado en el proyecto Vercel existente, conservando las variables. Confirmar READY y el alias público. Evitar una ventana prolongada de clientes antiguos.
4. Comprobar con cuentas de prueba autorizadas la entrega a dos responsables, la lectura privada, la primera apertura y el cierre. Revisar Safari físico.
5. Si falla la interfaz, volver al despliegue anterior. Mantener las columnas, funciones y avisos para conservar la historia. Ante un problema de base, suspender la nueva funcionalidad y preparar una migración compensatoria revisada. No borrar inicios ni revertir datos de usuarios.

## Evidencias

| Vista | Móvil | Escritorio |
| --- | --- | --- |
| Tablero | ![Tablero a 390 px](resumen390.png) | ![Tablero a 1440 px](resumen1440.png) |
| Filtro pendiente | ![Filtro pendiente a 390 px](pendientes390.png) | ![Filtro pendiente a 1440 px](pendientes1440.png) |
| Bandeja | ![Bandeja a 390 px](inbox390.png) | ![Bandeja a 1440 px](inbox1440.png) |
| Campana | ![Campana a 390 px](avisos390.png) | ![Campana a 1440 px](avisos1440.png) |
| Apertura | ![Apertura a 390 px](inicio390.png) | ![Apertura a 1440 px](inicio1440.png) |
| Inicio en administración | ![Inicio en administración a 390 px](primerinicio390.png) | ![Inicio en administración a 1440 px](primerinicio1440.png) |

[Contador y filtro de terminadas después de confirmar](terminadaNueva390.png)

## Eliminación administrativa y reglas R17 y R19

El botón, el diálogo, la acción del administrador, el borrado con Supabase y el trigger de protección ya existían. Esta ampliación conserva la política de [R17 y R19](../../prd/PRD.md) y refuerza el mismo trigger en la migración 05. No añade una operación de borrado con responsables.

1. Para una tarea pendiente, usar **Revisar responsables** en el detalle, desmarcar todos y guardar la edición. La retirada revoca el acceso y elimina los avisos de esa asignación mediante la clave foránea. Las demás tareas conservan sus notificaciones.
2. Si sigue sin responsables ni ejecución, pulsar **Eliminar tarea**. El diálogo identifica la tarea y avisa de la irreversibilidad. Cancelar conserva la tarea sin reasignarla. El retiro anterior ya está guardado.
3. Al confirmar, solo el administrador o superadministrador puede borrar. Supabase vuelve a evaluar las condiciones en la operación de borrado. La aplicación exige una fila eliminada para mostrar el éxito y volver a Todas las tareas.

El vencimiento por sí mismo no impide borrar. Se conservan las tareas terminadas, iniciadas incluso con cero marcas, con observaciones de ejecución o con actividad previa del checklist, aunque haya vuelto a cero. Las indicaciones iniciales del administrador no cuentan como observaciones de ejecución. Un bloqueo de edición vigente impide borrar temporalmente. Si otro responsable inicia antes de confirmarse el retiro, el inicio sigue protegiendo la tarea.

**Decisión para el equipo.** R17 exige el retiro previo. Permitir retirar y borrar en una sola confirmación sería una ampliación del PRD que requiere aprobación explícita de Pau y del equipo. No se propone relajar R19.

**Publicación.** Esta revisión modifica el archivo 05 aún pendiente de aplicar en producción. Usar su versión final sobre 01–04. Si otro entorno ya aplicó una versión previa de 05, comparar su historial y preparar una migración incremental del trigger para ese entorno. No volver a ejecutar el archivo completo sobre objetos existentes.

### Evidencias del borrado

WebKit con HTTPS local y Supabase desechable. Se verificó el retiro, la cancelación seguida de recarga, la confirmación, el regreso al listado, los contadores y la desaparición del aviso correspondiente. En integración se probaron dos borrados simultáneos, bloqueo de edición, acceso de estudiante, conservación de otras notificaciones y protección de inicios y observaciones sin pasos marcados.

[Guía de retiro](guia1440.png) · [Diálogo móvil](borrar390.png) · [Diálogo de escritorio](borrar1440.png) · [Confirmación en Todas las tareas](borrada390.png)
