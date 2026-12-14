# Retroalimentación del cliente — Demo del Avance 3

**Proyecto:** Interact2Hack Staff  
**Fecha:** 2 de diciembre de 2026  
**Actividad:** Presentación del prototipo y retroalimentación del cliente.

## 1. Contexto de la presentación

Al inicio de la presentación se explicó al cliente que, antes de comenzar la implementación del Avance 3, fue necesario atender las observaciones y corregir los aspectos pendientes del Avance 2, correspondientes al PRD y al sistema de diseño. Este proceso tomó más tiempo del previsto y redujo el tiempo disponible para el desarrollo del prototipo.

A pesar de ello, durante la clase se presentó una demostración local e interactiva de la herramienta, desarrollada en HTML, CSS y JavaScript, que permitió visualizar el funcionamiento previsto de los perfiles de administrador y estudiante.

## 2. Demostración presentada

Se presentó el recorrido principal de la herramienta mediante datos de ejemplo:

- **Vista del administrador:** creación y asignación de tareas, definición del lugar y la fecha y hora límite, incorporación de un checklist y seguimiento del progreso y del cumplimiento.
- **Vista del estudiante:** visualización de las tareas correspondientes a su perfil, registro del cumplimiento de los pasos del checklist y confirmación de la tarea una vez completados todos los pasos.

La demostración permitió ilustrar la propuesta visual y el flujo de interacción entre ambos perfiles. Se trató de un prototipo local con almacenamiento en el navegador, sin autenticación real, base de datos, permisos en servidor ni asignación múltiple. Por tanto, no constituye evidencia de que dichas funcionalidades estén implementadas en la aplicación final.

## 3. Retroalimentación y cambios solicitados

### 3.1. Selección de fecha y hora

El cliente recomendó incorporar un calendario desplegable en el formulario de creación y asignación de tareas, para facilitar la selección de la fecha de vencimiento, acompañado de un control para definir la hora límite. El objetivo es que este proceso sea más intuitivo para el administrador.

### 3.2. Selección del aula o lugar

Debido a que el evento contará con un número reducido de espacios físicos, el cliente recomendó reemplazar el campo de texto libre por una lista desplegable de aulas o lugares disponibles. Esto facilitaría la selección y reduciría las inconsistencias en los nombres de las ubicaciones.

### 3.3. Buscador de estudiantes

El equipo consultó al cliente sobre la conveniencia de incorporar un buscador de estudiantes al momento de asignar una tarea. El cliente indicó que no era indispensable, aunque podría ser un detalle útil para mejorar la experiencia del administrador. Se registra como una mejora opcional, no como un requisito obligatorio.

### 3.4. Campo de observaciones

El cliente solicitó incorporar un campo denominado «Observaciones» en el formulario de creación de tareas. Este campo deberá estar disponible para que el administrador pueda dejar indicaciones adicionales o mensajes dirigidos a los estudiantes responsables.

Su implementación es un requerimiento solicitado por el cliente, mientras que su llenado será opcional para el administrador. La ausencia de observaciones no deberá impedir la creación de una tarea.

### 3.5. Comportamiento de las tareas al vencer

El cliente recomendó diferenciar el comportamiento de las tareas vencidas según si su ejecución comenzó antes de la fecha y hora límite:

| Situación | Comportamiento solicitado |
| --- | --- |
| Tarea iniciada antes del vencimiento | Permitir que el estudiante continúe completando el checklist y confirme la tarea, aunque haya superado la fecha y hora límite. |
| Tarea no iniciada al momento del vencimiento | Impedir que el estudiante inicie, ejecute o confirme la tarea después de su vencimiento. |

Esta regla busca evitar que el vencimiento interrumpa una actividad que ya se encuentra en ejecución, sin permitir que se inicien tareas fuera del plazo establecido.

### 3.6. Ajustes al diseño de los botones

En cuanto al diseño visual, el cliente recomendó utilizar botones con esquinas rectas o cuadradas, evitando en lo posible los bordes redondeados.

Esta recomendación se aplica específicamente a los botones. Otros componentes de la interfaz, como las tarjetas, podrán conservar esquinas redondeadas cuando resulte coherente con el sistema de diseño.

## 4. Aspectos revisados y aprobaciones

Durante la presentación se revisó el recorrido propuesto para los perfiles de administrador y estudiante. La retroalimentación se centró en mejorar el formulario de creación y asignación de tareas, las reglas de vencimiento y determinados elementos visuales.

No se registraron aprobaciones explícitas de funcionalidades específicas ni una aprobación formal del prototipo completo.

## 5. Preguntas y puntos pendientes de definición

A partir de la retroalimentación, el equipo deberá precisar los siguientes aspectos antes de implementar los cambios:

- ¿Qué aulas y lugares estarán disponibles en la lista desplegable?
- ¿Qué acción determinará que una tarea ha sido iniciada: marcar el primer paso del checklist o registrar su inicio mediante otro mecanismo?
- En tareas con varios responsables, ¿el inicio por parte de uno de ellos habilitará la continuación para todos?
- ¿Cómo se reflejará en el tablero del administrador una tarea completada después de su vencimiento?
- ¿Se incorporará el buscador de estudiantes en esta etapa o se dejará como mejora posterior?

Estos puntos son preguntas derivadas de la retroalimentación y no acuerdos confirmados durante la presentación.

## 6. Próximos pasos

El equipo deberá revisar las observaciones recibidas e incorporarlas, según corresponda, al PRD, al sistema de diseño (`DESIGN.md`), al backlog y a las especificaciones de implementación. Se deberá prestar especial atención a la nueva regla de vencimiento y verificar su cumplimiento tanto en la interfaz como en la lógica de la aplicación y la base de datos.

Las modificaciones quedan registradas como pendientes de implementación o verificación en la aplicación final. El buscador de estudiantes se mantiene como una mejora opcional.

## 7. Seguimiento posterior a la demo · SPEC-08

**Aclaración del profesor.** Una tarea abierta se puede ejecutar normalmente antes del vencimiento. Desde el instante exacto del límite, solo se puede seguir guardando cambios y confirmar si al menos un paso del checklist se marcó y guardó correctamente antes del plazo. La tarea vencida sigue visible, como recoge P-35. Esta aclaración precisa el comportamiento descrito en §3.5.

**Acuerdos de implementación de María Paula y Carlos.** El primer guardado válido registra el inicio a nivel de tarea y este se conserva aunque después se desmarquen todos los pasos. El inicio es compartido entre los responsables vigentes, incluidos los incorporados después mediante una asignación permitida. Un cambio de hora límite rige cualquier intento de inicio posterior. Si ya hubo un inicio válido, adelantar el plazo no quita el derecho a continuar. Las tareas terminadas siguen en solo lectura.

**Separación de campos.** El pedido del cliente en §3.4 se incorpora como «Indicaciones del administrador», opcionales al crear. El equipo acordó almacenar ese texto en `indicaciones_admin` y reservar `observaciones` para los comentarios de ejecución del estudiante. Los valores existentes de `observaciones` se conservan en ese campo.

Los acuerdos sobre el inicio compartido, el cambio de plazo y los nombres de campos se registran como decisiones del equipo. Las secciones anteriores conservan las preguntas y lo ocurrido durante la demo. El [contrato de SPEC-08](../specs/SPEC-08.md) recoge las validaciones y el tratamiento de datos históricos pendientes de implementación.
