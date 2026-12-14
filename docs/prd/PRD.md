# PRD · Plataforma de coordinación del staff de Interact2Hack

**Estado:** Borrador v0.4 (Avance 3), con adenda de SPEC-08. **Fecha de la versión base:** 1 de diciembre de 2026. **Equipo:** María Paula Baca y Carlos Aluisa.

**Historial de versiones**

| Versión | Cambio |
|---|---|
| v0.3 | Avance 2 (25 de noviembre de 2026): consolidación de respuestas y supuestos de `docs/cliente/preguntas.md` y decisiones del equipo sobre la revisión de v0.2. |
| v0.4 | Simplificación editorial: reglas reducidas a una línea verificable, supuestos repetidos consolidados en la sección 8 y referenciados por identificador, y redundancias eliminadas. No agrega ni cambia requisitos, decisiones técnicas ni decisiones del cliente. Se conservan todos los identificadores y la trazabilidad. |
| v0.4 · Adenda SPEC-08 | Incorpora la aclaración posterior del profesor sobre el vencimiento y los acuerdos del equipo sobre el inicio, cambios de plazo e indicaciones. Conserva los identificadores de la versión base. |

**Fuentes y procedencia**
- **[DESC]**: `docs/fuentes/descripcion-proyecto.md`.
- `docs/cliente/preguntas.md`: preguntas y respuestas del cliente del 11 de noviembre (**P-xx**), temas adicionales de la consolidación (**T-x**) y aclaraciones posteriores (**AC-xx**).
- [Demo del 2 de diciembre y seguimiento de SPEC-08](../cliente/demo-2-dic.md): **[DEMO]** registra las solicitudes del cliente durante la demo; **[PROFESOR]** identifica la aclaración posterior sobre vencimiento; **[EQUIPO]** identifica los acuerdos de implementación de María Paula y Carlos.

**Convención de supuestos.** La sección 8 conserva los identificadores **S-xx** y registra si la decisión sigue pendiente, se precisó por el profesor o se acordó dentro del equipo. Un acuerdo académico o de implementación no equivale a aprobación del cliente. Las restricciones deducidas de [DESC] se registran como supuestos salvo confirmación expresa de la fuente, como en S-16a. Las preguntas sin respuesta son **puntos abiertos (A-xx)**.

| Identificador | Qué es |
|---|---|
| S-01 a S-35 (con guion) | Supuestos |
| S1 a S4 / C1 a C5 / M1 a M16 / W1 a W9 | Requisitos Should / Could / Must / Won't |
| CE1 a CE8 | Criterios de éxito |

---

## 1. Problema y contexto

Interact2Hack es un hackathon cuyo staff, formado por estudiantes, ejecuta muchas tareas operativas en distintos lugares y con horas límite. No existe una herramienta común para repartirlas, explicarlas paso a paso, confirmar su ejecución y ver qué está atrasado o por vencer **[DESC]**.

La plataforma permite:
- A los administradores, crear tareas con checklist, fecha y hora de vencimiento, lugar, descripción y uno o varios responsables **[DESC]**, **P-10**.
- A los estudiantes, ver sus tareas, completar los pasos y confirmar la finalización **[DESC]**, **P-25**.
- A los administradores, seguir el cumplimiento en un tablero que muestra primero lo vencido y lo por vencer **P-23**, **P-31**, **P-33**.

**La confirmación es manual (P-25).** Aunque [DESC] dice que con todos los checks confirmados «se confirma la ejecución», P-25 (más específica y posterior) aclara que la confirma el estudiante y solo con todos los pasos marcados.

El uso será sobre todo en celular, en movimiento durante el evento **P-39**. La interfaz sigue la identidad visual «Señal Neón», cuyo brand board entregó el cliente a través del profesor **AC-01**.

**Calendario académico [DESC]:** Avance 1 (preguntas), 11 de noviembre; Avance 2 (PRD, brandboard y sistema de diseño), 23 de noviembre; Avance 3 (avance funcional), 2 de diciembre; presentación final, 16 y 17 de diciembre.

---

## 2. Usuarios y perfiles

| Perfil | Quién es y qué hace | Fuente |
|---|---|---|
| **Super admin** | Responsable general; tiene «permisos mayores y más acceso» que un administrador. Herencia de todos los permisos del administrador y permisos adicionales: S-01 (A-01). | P-01; S-01 |
| **Administrador** | Coordinador de un área (aulas, escenarios); puede haber varios y «en teoría» tienen los mismos privilegios (S-21). Gestiona usuarios, tareas (crear, editar, eliminar, asignar) y disponibilidad del staff; supervisa el tablero. | [DESC], P-01, P-02, P-04 |
| **Estudiante (staff)** | Ejecuta tareas. Ve sus tareas asignadas y su estado, abre el detalle, marca pasos, desmarca los suyos antes de confirmar (S-29), añade observaciones, confirma la finalización y cambia su contraseña. | [DESC], P-06, P-25 |

**Datos de cuenta:** nombre y correo (P-05). No hay registro público: las cuentas las crea un administrador [DESC].

### Restricciones por perfil

Tipo: **Confirmada** (respaldo explícito del cliente); **Confirmada en parte** (el cliente dijo una parte, su aplicación es supuesto); **Supuesto** (derivada de [DESC] o decidida por el equipo, pendiente de validación).

| Perfil | Restricción | Tipo | Fuente | Regla |
|---|---|---|---|---|
| Estudiante | No confirma una tarea con algún paso sin marcar. | Confirmada | P-12, P-25 | R25 |
| Estudiante | No borra una tarea terminada. | Confirmada | P-03 | R19 |
| Estudiante | No ve tareas que no tiene asignadas. | Supuesto (de [DESC]) | S-33 | R9 |
| Estudiante | No crea, edita, elimina ni asigna tareas, ni gestiona usuarios. | Supuesto (de [DESC]) | S-33 | R9 |
| Estudiante | No desmarca pasos marcados por otra persona. | Supuesto | S-29 | R46 |
| Estudiante | No modifica una tarea tras confirmarla. | Supuesto | S-11 | R29 |
| Estudiante | No modifica una tarea de la que ya no es responsable; sus pasos marcados conservan autoría. | Supuesto (de S-07, S-29, S-33) | S-07, S-29, S-33 | R43, R46 |
| Administrador | No borra una tarea terminada. | Confirmada | P-03 | R19 |
| Administrador | No edita una tarea que otro administrador está editando (mecanismo: S-17). | Confirmada | P-13 | R18 |
| Administrador | No borra una tarea con responsables ni con actividad de ejecución registrada. | Confirmada en parte | P-13; S-28 | R17 |
| Administrador | No marca pasos ni confirma tareas por un estudiante. | Supuesto | S-27 | R47 |
| Administrador | No crea, edita ni elimina cuentas de administrador. | Supuesto | S-01 | R8 |
| Super admin | Mismas restricciones de tareas que el administrador (R17, R19, R47). | Como el administrador | P-03, P-13; S-27, S-28 | R17, R19, R47 |
| Super admin | No elimina la última cuenta de super admin. | Supuesto | S-26 | R44 |

---

## 3. Objetivos y éxito

### Objetivos

| # | Objetivo | Fuente |
|---|---|---|
| O1 | Repartir el trabajo del staff con tareas claras, paso a paso y con responsables definidos. | [DESC] |
| O2 | Dejar constancia confiable de qué se hizo, quién y cuándo se terminó. | P-03, P-18, P-32 |
| O3 | Detectar a tiempo tareas vencidas o por vencer para que los administradores actúen. | P-23, P-33, P-34, P-37 |
| O4 | Uso cómodo desde el celular durante el evento. | P-39 |
| O5 | Uso real durante el hackathon. Se evalúa fuera de la entrega académica (depende de la fecha del evento, A-13) y no hay métricas acordadas con el cliente. | S-15 |

### Criterios de éxito

CE1 a CE8 son criterios de verificación del equipo para la entrega académica, comprobables en demostración; no son requisitos aprobados por el cliente.

| # | Criterio | Objetivo | Fuente |
|---|---|---|---|
| CE1 | Un administrador crea una tarea completa (fecha y hora, lugar, descripción, checklist, responsables) y la asigna a uno o varios estudiantes. | O1 | [DESC], P-10 |
| CE2 | Un estudiante no puede confirmar una tarea con algún paso sin marcar. | O1, O2 | P-12, P-25 |
| CE3 | En cada tarea terminada se ve quién marcó cada paso y la hora de finalización, y no se puede borrar. | O2 | P-03, P-18, P-32 |
| CE4 | Al entrar, el administrador ve una cuadrícula de tarjetas ordenada por estado, con lo por vencer destacado arriba. | O3 | P-23, P-31, P-33 |
| CE5 | (a) **Indispensable (M11, M12):** al consultar o actualizar el tablero, una tarea que llegó a su hora límite sin terminarse aparece vencida y en primer lugar, y cada tarea muestra el estado de R35. (b) **Parte de S3 (Should):** el tablero se actualiza sin recargar en máximo 60 s (S-10); solo se exige si se implementa S3, que no pasa a Must. | O3 | P-34, P-37; S-10, A-23 |
| CE6 | Un estudiante completa una tarea en celular sin zoom ni desplazamiento horizontal. Se prueba con 360 px (referencia de prueba, no límite de compatibilidad); objetivo mínimo de diseño: 320 px. La verificación se documenta en DESIGN.md. | O4 | P-39 |
| CE7 | En la demostración del Avance 3 y en la presentación final, con un administrador y al menos dos estudiantes, se completa crear → asignar → ejecutar → confirmar → consultar en el tablero. Los estudiantes usan celular; el administrador, celular o computadora (el celular no es exigencia del cliente para su perfil). En el Avance 3 pueden usarse cuentas creadas previamente, porque M3 no está en el subconjunto provisional (S-22). | O1 a O4 | Equipo (criterio académico) |
| CE8 | Un estudiante no ve tareas no asignadas. La plataforma rechaza eliminar tareas que incumplen R17 (con responsables en cualquier estado, terminadas o con actividad registrada D1, aunque luego los pasos vuelvan a cero o se retiren los responsables) y permite eliminar las demás, también vencidas o por vencer. | O1, O2 | P-03, P-13; S-28, S-33 |

---

## 4. Alcance (MoSCoW)

La clasificación es propuesta del equipo: el cliente no respondió qué es indispensable (P-46, P-48; A-09; S-22).

**Subconjunto provisional para el Avance 3 (2 de diciembre):** M1, M2, M5 a M12 y M15 (S-22). M10 se incluye porque P-18 pide ver quién marcó cada paso; M15 porque el diseño móvil se construye desde el inicio. No está confirmado por el cliente ni por el profesor.

### Must have

- **M1.** Inicio de sesión con usuario y contraseña, sin registro público **[DESC]**.
- **M2.** Tres perfiles: super admin, administrador y estudiante **P-01**, **[DESC]**.
- **M3.** Gestión de usuarios (ver, crear, editar, eliminar) por administradores **[DESC]**. Restricciones: R8, R44, R45.
- **M4.** Cambio de contraseña por el propio usuario **P-06**.
- **M5.** Gestión de tareas (ver, crear, editar, eliminar) con fecha y hora de vencimiento, lugar o aula, descripción y checklist **[DESC]**, **P-10**. Eliminación sujeta a M14.
- **M6.** Asignación a uno o varios estudiantes, sin responsable principal **[DESC]**, **P-22**.
- **M7.** Lista de tareas asignadas al estudiante, con su estado **[DESC]**.
- **M8.** Detalle de la tarea con su información, formulario del checklist, campo de observaciones y botón de guardar **[DESC]**. Guardar y confirmar: R42; fallos: R43.
- **M9.** Confirmación por el estudiante, solo con todos los pasos marcados **P-12**, **P-25**.
- **M10.** Registro de quién marcó cada paso **P-18**, **P-32**. Autoría y desmarcado: R46.
- **M11.** Cinco estados (vencida, por vencer, en ejecución, sin asignar, terminada) calculados automáticamente **P-23**, **P-34**. Criterios de «en ejecución», «por vencer» y precedencia: S-08, S-09, S-25.
- **M12.** Tablero de cumplimiento en la página de inicio del administrador: cuadrícula de tarjetas ordenada por estado y alerta visual arriba para lo por vencer **P-23**, **P-31**, **P-33**.
- **M13.** Archivo de tareas terminadas (no se borran) y conservación del historial aunque se elimine al estudiante **P-03**, **P-32**.
- **M14.** Protecciones al editar y eliminar: edición simultánea (R18, **P-13**), tarea terminada (R19, **P-03**) y tarea en ejecución (R17, **P-13**, S-28).
- **M15.** Diseño pensado primero para celular **P-39**.
- **M16.** Identidad visual «Señal Neón» según `docs/diseno/Interact2Hack-Brandboard.html`, entregado por el cliente vía el profesor **AC-01**, **P-43**, **P-44**. AC-01 no aprueba las decisiones de interfaz del equipo. Pendientes: adaptaciones que agregan elementos a la marca o cambian sus reglas (A-10) y archivos independientes del logotipo (A-12).

### Should have

- **S1.** Gestión del estado o disponibilidad del staff por el administrador (p. ej. calamidad) **P-02**, **P-04**.
- **S2.** Cambio de responsables de una tarea ya asignada. Una persona incorporada mediante una asignación permitida puede continuar una vencida con inicio válido (R22, R30; P-35, S-07).
- **S3.** Actualización del tablero sin recargar **P-31** (S-10).
- **S4.** Historial de tareas terminadas con quién marcó cada paso y hora de finalización **P-32**. La hora de cada paso: S-20.

### Could have

- **C1.** Fotografías como evidencia al completar una tarea («se podría») **P-16**.
- **C2.** Aviso continuo al estudiante al perder conexión durante un checklist **P-41** (S-12). Ver W9.
- **C3.** Filtros del tablero por responsable y por lugar o aula **P-29**, **P-30** (S-13).
- **C4.** Archivos o imágenes de referencia en la tarea **P-15** (S-13).
- **C5.** Recuperación de contraseña por cuenta propia **P-07** (S-04).

### Won't have

- **W1.** Categorías o áreas de tareas (no relevantes para el cliente) **P-17**.
- **W2.** Responsable principal o líder de tarea (por ahora innecesario) **P-22**.
- **W3.** Dependencias entre tareas **P-11**.
- **W4.** Aprobación de tareas terminadas por un administrador **P-27** (S-24, A-19).
- **W5.** Tareas recurrentes **P-14** (S-14).
- **W6.** Estado «bloqueada» y solicitudes de reasignación del estudiante **P-21**, **P-28** (S-14).
- **W7.** Reportes descargables y medición del retraso **P-38**, **P-47** (S-14, A-21).
- **W8.** Notificaciones fuera de la plataforma (correo, push); el cliente pidió alerta visual en la página **P-33**.
- **W9.** Trabajo completo sin conexión con sincronización posterior **P-41** (S-12).

---

## 5. No-alcance

- Registro abierto o invitaciones con enlace propio **[DESC]**.
- Gestión del hackathon (participantes, equipos, jurado, inscripciones, calificaciones); solo staff **[DESC]** (S-16a).
- Turnos o asistencia del staff, más allá de su estado o disponibilidad **P-02**, **P-04**.
- Chat entre administradores y estudiantes (S-16b).
- Categorías de tareas (W1), aprobación de terminadas (W4), trabajo sin conexión (W9), medición del retraso (W7; solo se consultan hora límite y hora de finalización, R24) y demás funciones *Won't have*.

---

## 6. Reglas de negocio

Cada regla es una línea normativa; las referencias S-xx indican la parte que es supuesto provisional. R28 se divide en R28a y R28b.

**D1 · Actividad registrada (S-28).** Existe desde que se guarda correctamente por primera vez un paso marcado (R42). Un cambio nunca guardado no cuenta. Una vez registrada no desaparece aunque se desmarquen pasos, se retiren responsables o se reasigne la tarea. Para R30, ese primer guardado registra el inicio a nivel de tarea si ocurre estrictamente antes del plazo vigente. Guardar solo observaciones no establece el inicio. Un inicio válido se conserva también si se modifica el plazo [EQUIPO].

**Acceso y cuentas**

- **R1.** Solo se accede iniciando sesión; no hay registro público y las cuentas las crea un administrador.
- **R2.** Toda cuenta tiene nombre y correo.
- **R3.** Cada usuario puede cambiar su propia contraseña.
- **R4.** El administrador entrega las credenciales iniciales directamente al estudiante; la plataforma no las envía (S-03).
- **R5.** Si un estudiante olvida su contraseña, un administrador se la restablece (S-04).

**Perfiles y permisos**

- **R6.** Existen tres perfiles: super admin, administrador y estudiante.
- **R7.** Cada administrador se encarga de un área y «en teoría» todos tienen los mismos privilegios; todos ven y gestionan todas las tareas sin distinguir por área (S-21).
- **R8.** El super admin puede todo lo que puede un administrador y es el único que crea, edita o elimina cuentas de administrador (S-01).
- **R9.** El estudiante ve solo su lista de tareas asignadas y su estado **[DESC]**; no ve las de otros ni gestiona tareas o usuarios (S-33). Para ejecutar una tarea vencida necesita una asignación vigente y que la tarea tenga un inicio válido (R22, R30; S-07).
- **R44.** Siempre existe al menos un super admin y no se puede eliminar al último (S-26).
- **R47.** Ni administradores ni super admin marcan pasos ni confirman tareas en nombre de un estudiante (S-27).

**Usuarios y disponibilidad**

- **R10.** Al eliminar a un estudiante se conserva el historial de las tareas que completó.
- **R11.** El administrador puede cambiar el estado o disponibilidad de un miembro del staff.
- **R12.** Si un estudiante deja de estar disponible, sus tareas pendientes no cambian solas y el administrador decide si las reasigna (S-02).
- **R45.** Al eliminar a un estudiante, sus tareas no terminadas permanecen y quedan para reasignar (S-32): se conservan los demás responsables; si no queda ninguno, la tarea queda sin responsables y su estado se recalcula con R35 (tarjeta «Sin responsables», R39); sus pasos marcados conservan autoría; si hubo actividad, rige R17.

**Tareas**

- **R13.** Toda tarea tiene fecha y hora de vencimiento, descripción (P-10) y checklist ([DESC]); el lugar o aula es dato de la tarea y obligatorio (S-35); el checklist tiene al menos un paso (S-34). El administrador puede incluir indicaciones opcionales al crear la tarea [DEMO]. Se almacenan por separado de las observaciones de ejecución (R27) [EQUIPO].
- **R14.** El responsable es dato de creación y existe el estado «sin asignar»; se puede guardar una tarea sin responsables para asignarla después (S-23), y su estado se calcula con R35 (sin responsables no implica «sin asignar»; si está vencida o por vencer conserva ese estado y su tarjeta indica «Sin responsables», R39).
- **R15.** Las tareas son independientes: el estudiante las hace en cualquier orden.
- **R16.** Las tareas no se clasifican por categoría ni área.
- **R17.** Solo se elimina una tarea sin responsables, sin actividad registrada (D1) y no terminada, en cualquier estado; en otro caso se rechaza (S-28, aplicación de P-13; terminada: R19).
- **R18.** Dos administradores no editan la misma tarea a la vez; el segundo recibe un aviso y no puede guardar hasta que el primero termine (S-17).
- **R19.** Una tarea terminada queda archivada y nadie puede borrarla, en ningún caso.

**Asignación**

- **R20.** Una tarea se asigna a uno o varios estudiantes, sin responsable principal.
- **R21.** Los responsables de una tarea comparten un mismo checklist (S-05).
- **R22.** El administrador puede cambiar los responsables de una tarea no terminada, también vencida (S-07). Se conserva la protección de R17, el estado se recalcula con R35 y los nuevos responsables heredan el inicio válido de la tarea (R30) [EQUIPO].

**Ejecución**

- **R23.** Todos los pasos del checklist son obligatorios.
- **R24.** Cada paso marcado guarda quién lo marcó y la tarea guarda su hora de finalización; con la hora límite (R13) se consulta si terminó después de vencer, sin calcular ni medir el retraso (W7); la hora de cada paso también se guarda (S-20).
- **R25.** Una tarea no se termina sola: el estudiante la confirma y solo si todos los pasos están marcados (con varios responsables, R26).
- **R26.** Con varios responsables basta que uno confirme (S-06).
- **R27.** El estudiante puede escribir observaciones opcionales de ejecución y persistirlas al guardar avance o confirmar (R42). Son independientes de las indicaciones del administrador (R13) [EQUIPO].
- **R28a.** La confirmación del estudiante da la tarea por terminada.
- **R28b.** El administrador no aprueba las tareas terminadas (S-24).
- **R29.** Una tarea confirmada no se puede editar, ni por el estudiante ni por el administrador (S-11).
- **R30.** Antes del vencimiento, los responsables vigentes pueden ejecutar una tarea abierta. La tarea vencida sigue visible y solo permite guardar cambios o confirmar si al menos un paso se guardó antes de la hora límite [PROFESOR] (R34, S-19). El primer guardado válido establece un inicio persistente y compartido por todos los responsables vigentes, incluidos los incorporados mediante una asignación permitida. Si cambia la hora límite, la nueva fecha rige la posibilidad de iniciar; un inicio ya válido conserva el derecho a continuar aunque se adelante el límite [EQUIPO] (D1, R22, S-07). La tarea terminada se consulta en solo lectura (R29).
- **R42.** Guardar y confirmar son acciones distintas (S-30): «Guardar» registra pasos y observaciones sin terminar la tarea; «Confirmar» guarda el progreso final y la termina (solo con todos los pasos marcados, R25). Ambas acciones respetan el límite de R30 y registran el inicio si guardan la primera marca válida (D1). Al guardar, se conservan los cambios de otro responsable en pasos diferentes.
- **R43.** Si falla el guardado o la confirmación, la interfaz informa el motivo y conserva los cambios locales mientras el usuario siga en la pantalla, sin sincronización sin conexión (W9, S-31). El servidor rechaza las escrituras si se perdió la asignación, la tarea ya se confirmó o venció sin inicio válido (R9, R22, R29, R30, R46). Se ofrece reintento para fallos recuperables y solo se muestra éxito tras una operación completada.
- **R46.** Mientras sea responsable, cada estudiante solo desmarca los pasos que marcó él mismo y solo antes de la confirmación (S-29); los pasos y su autoría se conservan aunque su autor sea reasignado o eliminado; quién corrige un paso marcado por error si su autor ya no está disponible es el punto abierto A-19.

**Estados y vencimientos**

- **R31.** Toda tarea está siempre en uno de cinco estados: vencida, por vencer, en ejecución, sin asignar o terminada.
- **R32.** Una tarea con responsables, no terminada, no vencida ni por vencer está «en ejecución», aunque no tenga pasos marcados (S-08).
- **R33.** Una tarea no terminada está «por vencer» desde 30 minutos antes de su hora límite (inclusive) hasta justo antes de ella; el umbral es único (S-09).
- **R34.** Al llegar la hora límite sin estar terminada, la tarea pasa sola a «vencida»; desde el instante exacto está vencida, no por vencer (P-34, S-09).
- **R35.** El estado se calcula con esta precedencia (distinta del orden del tablero, R37): 1) terminada; 2) si no, vencida; 3) si no, por vencer; 4) si no y con responsables, en ejecución; 5) si no, sin asignar (S-25); agregar, retirar o eliminar responsables no fija el estado, siempre se recalcula (p. ej. vencida o por vencer sin responsables conserva ese estado y su tarjeta indica «Sin responsables», R39).

**Tablero de cumplimiento**

- **R36.** El tablero es la página de inicio del administrador y muestra una tarjeta por tarea.
- **R37.** El tablero se ordena por estado: vencidas, por vencer, en ejecución, sin asignar, terminadas; dentro de «por vencer», por fecha de vencimiento de la más cercana a la más lejana (P-23; el sentido es S-25).
- **R38.** Las tareas por vencer se destacan con una alerta visual en la parte superior de la página.
- **R39.** Cada tarea muestra su responsable y, en el historial, quién marcó cada paso; si no tiene responsables, su tarjeta lo indica en cualquier estado (S-25).

**Experiencia**

- **R40.** Toda funcionalidad del estudiante debe poder usarse con comodidad en celular.
- **R41.** La interfaz sigue la identidad «Señal Neón» del brand board (AC-01); no aprueba las decisiones de interfaz del equipo, y las adaptaciones que agregan elementos o cambian reglas de la marca están pendientes (A-10).

---

## 7. Épicas

| Épica | Alcance | Cubre |
|---|---|---|
| **E1 · Acceso y cuenta propia (Must)** | Entrar con credenciales dadas por un administrador, sin registro, y cambiar la contraseña propia. El administrador llega al tablero; el estudiante a su lista de tareas (sin ver las de otros, S-33). | R1 a R5, R9 |
| **E2 · Gestión de usuarios y perfiles (Must)** | Ver, crear, editar y eliminar cuentas (nombre, correo, perfil) con las restricciones de super admin, último super admin, administradores y estudiante eliminado. | R2, R6 a R8, R10, R44, R45, R47 |
| **E3 · Gestión de tareas (Must)** | Ver, crear, editar y eliminar tareas con fecha y hora, lugar, descripción y checklist, con las protecciones de edición y eliminación (R17 a R19). | R13 a R19 |
| **E4 · Asignación de tareas (Must)** | Asignar a uno o varios estudiantes, dejar sin responsables y cambiar responsables de tareas no terminadas, incluida la reasignación tras eliminar a un estudiante. | R14, R20 a R22, R45 |
| **E5 · Ejecución por el estudiante (Must)** | Ver tareas y detalle, marcar y desmarcar pasos, observaciones, guardar, confirmar y manejo de errores, pensado para celular. | R23 a R30, R28a, R28b, R40, R42, R43, R46, R47 |
| **E6 · Tablero y alertas (Must)** | Página de inicio del administrador: tarjetas ordenadas por estado, alerta arriba para lo por vencer y estados calculados automáticamente. | R31 a R39 |
| **E7 · Historial y archivo (Must)** | Tareas terminadas archivadas, no borrables ni editables y consultables con quién hizo cada paso, hora de finalización y hora límite. | R10, R19, R24, R29, R39 |
| **E8 · Disponibilidad del staff (Should)** | El administrador marca el estado o disponibilidad de cada miembro para decidir si reasigna sus tareas. | R11, R12 |
| **E9 · Identidad visual (Must)** | Logotipo, colores y tipografías de «Señal Neón», documentadas en el sistema de diseño del Avance 2. *Confirmado:* seguir el brand board (AC-01, P-43, P-44). *Pendiente con el cliente:* adaptaciones que agregan elementos o cambian reglas (A-10) y archivos del logotipo (A-12). *Decide el equipo de diseño:* el resto de decisiones de interfaz. AC-01 no aprueba las decisiones del equipo. | R41 |
| **E10 · Evidencias y continuidad (Could)** | Fotografías como evidencia, material de referencia, aviso de pérdida de conexión y filtros del tablero por responsable o lugar. Solo si las épicas Must están terminadas. | C1 a C4 |

---

## 8. Supuestos y puntos abiertos

### Supuestos

Decisiones provisionales del equipo; el cliente debe validarlas y **ninguna equivale a aprobación del cliente**. «Estado» resume la clasificación de `docs/cliente/preguntas.md`, donde están las justificaciones completas. **S-16a** no es supuesto: está confirmado por [DESC] y conserva su identificador por trazabilidad. S-16 se dividió en S-16a y S-16b; S-08 y S-09 se modificaron en v0.3; S-24 a S-35 se añadieron en v0.3.

| ID | Supuesto | Pregunta | Estado |
|---|---|---|---|
| S-01 | El super admin hereda los permisos del administrador y es el único que gestiona cuentas de administrador (R8). P-01 solo confirma «permisos mayores y más acceso». | P-01 | Pendiente |
| S-02 | Las tareas pendientes de un estudiante no disponible las reasigna el administrador si decide hacerlo (R12). | P-02, P-04 | Pendiente |
| S-03 | Credenciales iniciales entregadas directamente por el administrador (R4). | P-05 | Pendiente |
| S-04 | Contraseña olvidada restablecida por un administrador (R5); recuperación propia es Could (C5). | P-07 | Pendiente |
| S-05 | Checklist compartido entre responsables (R21); por eso cada paso registra quién lo marcó. | P-18 | Pendiente (P-18 solo confirma ver quién marcó cada paso) |
| S-06 | Basta que un responsable confirme (R26). | P-19 | Pendiente |
| S-07 | El administrador cambia responsables de tareas no terminadas, también vencidas (R22). Una asignación permitida conserva la elegibilidad derivada del inicio válido (R30). | P-20, P-35, [EQUIPO] | Reasignación como supuesto original; continuidad para el nuevo responsable acordada por el equipo. P-35 solo indica que otra persona «podría realizarla». |
| S-08 | «En ejecución» no exige pasos marcados (R32). v0.2 lo exigía; se cambió porque dejaba tareas asignadas sin estado. | P-24, P-23 | Pendiente (modificado en v0.3) |
| S-09 | Umbral de «por vencer» de 30 minutos, único para todas las tareas; límites exactos en R33 y R34. | P-49, P-34 | Pendiente (precisado en v0.3) |
| S-10 | El tablero refleja cambios en máximo 60 s sin recargar. Cifra del equipo, corresponde a S3; de ella depende solo la parte de S3 de CE5, no el cálculo de estados (R34, R35) ni la alerta (R38). | P-31 | Pendiente |
| S-11 | Una tarea terminada no se reabre ni se edita (R29). | P-26 | Pendiente (P-03 solo confirma que no se borra) |
| S-12 | Sin trabajo sin conexión; como máximo, aviso de pérdida de conexión (C2). Fallos de guardado: R43. | P-40, P-41 | Pendiente |
| S-13 | Filtros del tablero y adjuntos de referencia son deseables, no indispensables (Could). | P-15, P-29, P-30 | Pendiente |
| S-14 | Tareas recurrentes, estado «bloqueada», solicitudes de reasignación, reportes descargables y medición del retraso quedan fuera de esta versión. | P-14, P-21, P-28, P-38, P-47, P-48 | Pendiente |
| S-15 | La adopción real durante el hackathon (O5) no tiene métricas acordadas; CE1 a CE8 son de verificación académica. | P-46 | Pendiente |
| S-16a | La plataforma es solo para el staff; no gestiona participantes del hackathon. | — ([DESC]) | Confirmado por [DESC] (era supuesto en v0.2) |
| S-16b | La plataforma no incluye chat interno. | — | Pendiente |
| S-17 | Mecanismo de la restricción de edición simultánea (R18). | P-13; [EQUIPO] | El equipo acordó un bloqueo de cinco minutos por apertura del editor, renovable mientras la pestaña esté visible. Si se pierde, se conserva el borrador y se comprueba la versión actual antes de reanudar. P-13 recoge la restricción de edición simultánea. |
| S-18 | Fechas y horas usan la hora local de Ecuador. | — | Pendiente |
| S-19 | La formulación original permitía completar tareas vencidas. R30 ahora exige un paso guardado a tiempo y conserva la visibilidad de la tarea. | P-35, [DEMO], [PROFESOR], [EQUIPO] | P-35 respalda la visibilidad. El profesor precisó la condición y el equipo acordó cómo conservar y compartir el inicio. |
| S-20 | Se guarda también la hora de cada paso marcado (R24). La hora de finalización sí está respaldada por P-32. | P-18, P-32 | Pendiente |
| S-21 | Todos los administradores ven y gestionan todas las tareas, sin distinguir por área (R7). | P-01, P-17 | Pendiente (P-01 solo confirma que cada administrador tiene un área) |
| S-22 | La clasificación MoSCoW de la sección 4 y el subconjunto del Avance 3 (M1, M2, M5 a M12, M15) son propuesta del equipo. | P-46, P-48 | Pendiente |
| S-23 | Guardar una tarea sin responsables y asignarla después (R14). | [DESC], P-23 | Pendiente |
| S-24 | Sin aprobación del administrador: basta la confirmación del estudiante (R28b). | P-27 | Pendiente (nuevo en v0.3) |
| S-25 | Precedencia del estado (R35), indicación «Sin responsables» (R39) y orden de «por vencer» de más cercana a más lejana (R37); P-23 solo dice «por fecha de vencimiento». | P-23, P-34 | Pendiente (nuevo en v0.3) |
| S-26 | Siempre existe un super admin; no se elimina al último (R44). | P-01 | Pendiente (nuevo en v0.3) |
| S-27 | Administradores y super admin no marcan pasos ni confirman por un estudiante (R47). Se deduce de [DESC], que asigna esas acciones a los estudiantes sin prohibirlo expresamente. | [DESC], P-25 | Pendiente (nuevo en v0.3) |
| S-28 | Aplicación de «una tarea en ejecución no se puede borrar» (P-13) como protección de eliminación y definición de actividad registrada (R17). | P-13, P-03 | Pendiente (nuevo en v0.3) |
| S-29 | Desmarcado solo de pasos propios y conservación de autoría (R46). | P-18 | Pendiente (nuevo en v0.3) |
| S-30 | Diferencia entre guardar y confirmar y conservación de cambios concurrentes (R42). | [DESC], P-25 | Pendiente (nuevo en v0.3; se valida en A-19) |
| S-31 | Error y reintento recuperable; rechazo por pérdida de asignación, tarea confirmada o vencida sin inicio válido (R43, R30). | P-40, P-41, [PROFESOR] | Manejo de errores como supuesto original; el rechazo por vencimiento se deriva de la aclaración del profesor. |
| S-32 | Tareas no terminadas de un estudiante eliminado: reasignables, con autoría conservada (R45). | P-02, P-03 | Pendiente (nuevo en v0.3) |
| S-33 | El estudiante solo ve sus tareas asignadas y no gestiona tareas ni usuarios. [DESC] describe su lista de tareas y reparte la gestión entre administradores, sin prohibir expresamente ver otras; ninguna respuesta del cliente lo trata. | — ([DESC]) | Pendiente (nuevo en v0.3) |
| S-34 | El checklist tiene al menos un paso (R13); el cliente no validó un mínimo. | [DESC], P-10 | Pendiente (nuevo en v0.3) |
| S-35 | El lugar o aula es obligatorio (R13); [DESC] lo incluye pero no dice que sea obligatorio. | [DESC], P-10 | Pendiente (nuevo en v0.3) |

### Puntos abiertos

Preguntas sin respuesta del cliente, a cerrar idealmente antes del Avance 3. Se conservan A-01 a A-24; los grupos son etiquetas que no fusionan preguntas; **ningún punto se cierra** por adoptar una solución provisional. Los temas T-1 a T-10 de `preguntas.md` se añaden donde se indica: T-1 y T-2 en A-20; T-3 y T-4 en A-03; T-5 y T-6 en A-19; T-7 y T-10 en A-09; T-8 en A-09 y A-11; T-9 en A-13.

Categoría: **Cliente** (necesita decisión del cliente); **Provisional** (hay supuesto del equipo, pendiente de validar); **Posterior** (etapa posterior u opcional).

| ID | Punto abierto | Pregunta | Grupo | Categoría | Prioridad |
|---|---|---|---|---|---|
| A-01 | ¿Qué permisos tiene el super admin que no tenga un administrador? ¿Quién crea su cuenta? ¿Un administrador puede eliminar a otro? ¿Tiene todos los permisos del administrador (S-01)? ¿Pueden administrador o super admin marcar pasos o confirmar por un estudiante (S-27)? ¿Se acepta que siempre exista un super admin y no se elimine al último (S-26)? | P-01 | Perfiles y permisos | Cliente | Alta |
| A-02 | ¿Puede el administrador cambiar los pasos de una tarea que un estudiante ya empezó? ¿Se aplica «una tarea en ejecución no se puede borrar» como propone S-28? | P-13 | Edición y eliminación | Cliente | Media |
| A-03 | ¿Cuánto debe durar la sesión antes de pedir de nuevo el inicio de sesión? (T-3) ¿Cómo reciben los estudiantes sus credenciales iniciales (S-03)? (T-4) ¿Cómo se recupera una contraseña olvidada durante el evento (S-04)? | P-08, P-05, P-07 | Acceso | Cliente (sesión); Provisional (S-03, S-04) | Baja |
| A-04 | ¿La plataforma estará disponible solo durante el evento o también antes y después? | P-09 | Contexto operativo | Posterior | Baja |
| A-05 | ¿Cuál es el intervalo exacto para considerar una tarea «por vencer»? | P-49 | Modelo de estados | Cliente | Alta |
| A-06 | ¿Puede el administrador ampliar la hora límite de una tarea vencida y deja entonces de estar vencida? (Los estados se recalculan solos, R35; falta confirmar que pueda ampliarla.) ¿Se puede crear una tarea con hora límite ya pasada? | P-36 | Edición y eliminación | Cliente | Media |
| A-07 | ¿Cuántos estudiantes y administradores usarán la plataforma? | P-42 | Contexto operativo | Posterior | Baja |
| A-08 | ¿Hay conexión estable a internet en todos los espacios del evento? (Mientras tanto, R43 define qué pasa si falla un guardado.) | P-40, P-41 | Tiempo real y conexión | Cliente | Media |
| A-09 | ¿Cuáles son las tres funcionalidades indispensables y cuáles pueden esperar? (T-7) ¿Se necesitan tareas recurrentes, estado «bloqueada» o solicitudes de reasignación (S-14)? (T-8) ¿Filtros del tablero por responsable o lugar (S-13)? (T-10) ¿Se descarta la mensajería interna (S-16b)? | P-46, P-48, P-14, P-21, P-28, P-29, P-30 | Alcance | Cliente | Alta |
| A-10 | ¿Son aceptables las adaptaciones de interfaz que agregan elementos a la marca o cambian sus reglas: colores de estado fuera de la paleta, morado para «terminada», uso del lima y de la señal morada en el tablero? Posible tensión entre el lima de «en ejecución» (más tareas con S-08) y la regla de uso limitado del lima; se resolverá en las exploraciones de diseño. Lo que decide el equipo de diseño no se consulta una por una. *(Texto original: «¿La interfaz debe seguir la estética tecnológica del hackathon o ser más sobria?»)* | P-45 | Identidad visual | Cliente | Baja |
| A-11 | ¿Se confirma el adjunto de fotografías como evidencia? («se podría; depende de la base de datos»). (T-8) ¿Se necesitan archivos o imágenes de referencia en la tarea (S-13)? | P-16, P-15 | Adjuntos | Posterior | Baja |
| A-12 | ¿Hay archivos independientes del logotipo (SVG o PNG)? El brand board en HTML ya permite avanzar. *(Texto original: «Falta recibir la carpeta con la identidad visual del hackathon.»)* | P-43, P-44 | Identidad visual | Cliente (no bloquea) | Media |
| A-13 | ¿En qué fechas se celebra el hackathon? Sin ellas no se sabe el margen entre la presentación final y el evento. (T-9) ¿Se usa la hora local de Ecuador (S-18)? | — | Hora y calendario | Cliente | Media |
| A-14 | ¿Quién puede completar una tarea vencida: el responsable original, otra persona asignada por un administrador o ambos? Para SPEC-08, el equipo acordó que puede continuar cualquier responsable vigente si existe inicio válido (R30). | P-35, [PROFESOR], [EQUIPO] | Vencidas, reasignación y disponibilidad | Cliente (pregunta original); acuerdo del equipo para la entrega | Alta |
| A-15 | Si una tarea cumple las condiciones de varios estados (p. ej. vencida con pasos marcados o sin responsables), ¿cómo debe verse? Propuesta en S-25. ¿Las tareas por vencer se ordenan de la hora límite más cercana a la más lejana (S-25)? | P-23 | Modelo de estados | Provisional | Media |
| A-16 | ¿«En ejecución» significa que la tarea tiene responsables y no está terminada, vencida ni por vencer, aunque no tenga pasos marcados (S-08), o solo que ya tiene pasos marcados? *(Texto original: «¿En qué momento pasa una tarea a "en ejecución"?»)* | P-24 | Modelo de estados | Cliente | Alta |
| A-17 | ¿Qué debe pasar cuando un segundo administrador intenta editar una tarea que otro ya edita? | P-13; S-17 | Edición y eliminación | El equipo acordó que una segunda apertura espere a que el bloqueo se libere o caduque. | Baja |
| A-18 | ¿Cada administrador gestiona todas las tareas o solo las de su área? | P-01, P-17 | Perfiles y permisos | Cliente | Alta |
| A-19 | Con varios responsables, ¿comparten un mismo checklist? ¿Basta que uno confirme? ¿Cada estudiante solo desmarca sus pasos (S-29)? Si un paso se marcó por error y su autor fue reasignado o eliminado, ¿quién lo corrige? Al guardar un responsable, ¿se conservan los cambios de otro en pasos diferentes (S-30)? (T-5) ¿Se puede reabrir o editar una tarea terminada (S-11)? (T-6) ¿El administrador debe aprobar las terminadas (S-24)? | P-18, P-19, P-26, P-27 | Varios responsables y cierre | Cliente | Alta |
| A-20 | ¿Un administrador puede cambiar los responsables de una tarea asignada? Al vencer, ¿otro estudiante la toma o la asigna un administrador? (T-1) ¿Qué pasa con las tareas de un estudiante que deja el staff o no está disponible (S-02)? (T-2) ¿Un estudiante no disponible queda desactivado o solo marcado (P-04)? ¿Qué pasa con las tareas no terminadas de un estudiante eliminado (S-32)? ¿El estudiante solo ve sus tareas asignadas (S-33)? El contrato SPEC-06/SPEC-08 precisa que una asignación permitida conserva el inicio válido (R22, R30). | P-20, P-35, P-02, P-04, [EQUIPO] | Vencidas, reasignación y disponibilidad | Cliente (resto de preguntas); acuerdo del equipo sobre continuidad | Alta |
| A-21 | ¿Necesitan medir el tiempo de retraso o descargar reportes de cumplimiento? | P-38, P-47 | Alcance | Posterior | Baja |
| A-22 | ¿El responsable es obligatorio al crear una tarea o se guarda sin responsable y se asigna después (S-23)? ¿El checklist debe tener al menos un paso (S-34)? ¿El lugar o aula es obligatorio (S-35)? | [DESC], P-23, P-10 | Asignación | Provisional | Media |
| A-23 | ¿Cuánto retraso es aceptable entre que un estudiante termina una tarea y el administrador lo ve en el tablero? Propuesta en S-10. | P-31 | Tiempo real y conexión | Provisional | Baja |
| A-24 | ¿Es necesario registrar la hora exacta de cada paso o basta quién lo marcó y la hora de finalización? Propuesta en S-20. | P-18, P-32; S-20 | Historial | Provisional | Baja |

---

## 9. Trazabilidad

Cada regla se relaciona con su origen (P-xx, [DESC], AC-xx o S-xx, y su A-xx si lo tiene), su épica y su requisito MoSCoW. Tipo: **Cliente** (respuesta del cliente), **Fuente** ([DESC]), **Aclaración** (AC-xx), **Supuesto** (pendiente de validación); las combinaciones indican una parte de cada tipo.

| Regla | Resumen | Origen | Tipo | Épica | Requisito |
|---|---|---|---|---|---|
| R1 | Acceso solo con sesión; cuentas creadas por un administrador | [DESC] | Fuente | E1 | M1 |
| R2 | Cuenta con nombre y correo | P-05 | Cliente | E1, E2 | M3 |
| R3 | Cada usuario cambia su contraseña | P-06 | Cliente | E1 | M4 |
| R4 | El administrador entrega las credenciales | S-03 (P-05); A-03 | Supuesto | E1 | M1, M3 |
| R5 | El administrador restablece la contraseña | S-04 (P-07); A-03 | Supuesto | E1 | C5 |
| R6 | Tres perfiles | P-01, [DESC] | Fuente y cliente | E2 | M2 |
| R7 | Administradores por área, mismos privilegios; acceso a todas las tareas es supuesto | P-01; S-21 (P-01, P-17); A-18 | Cliente y supuesto | E2 | M2 |
| R8 | El super admin gestiona a los administradores | S-01 (P-01); A-01 | Supuesto | E2 | M3 |
| R9 | El estudiante ve sus tareas; para ejecutar una vencida necesita asignación vigente e inicio válido (R30) | [DESC]; S-33; S-07; A-20; [PROFESOR], [EQUIPO] | Fuente, supuesto y adenda | E1 | M7 |
| R10 | Se conserva el historial del estudiante eliminado | P-03 | Cliente | E2, E7 | M13 |
| R11 | El administrador gestiona la disponibilidad | P-02, P-04 | Cliente | E8 | S1 |
| R12 | Tareas de un estudiante no disponible: reasigna el administrador | S-02 (P-02); A-20 | Supuesto | E8 | S1, S2 |
| R13 | Datos de la tarea e indicaciones opcionales separadas de los comentarios del estudiante; lugar obligatorio y mínimo un paso son supuestos | [DESC], P-10; S-34, S-35; A-22; [DEMO], [EQUIPO] | Fuente, cliente, supuesto y acuerdo del equipo | E3 | M5 |
| R14 | Responsable al crear; «sin asignar»; guardar sin responsables; estado con R35 | [DESC], P-23; S-23, S-25; A-22 | Fuente, cliente y supuesto | E3, E4 | M5, M6 |
| R15 | Sin dependencias entre tareas | P-11 | Cliente | E3 | W3 |
| R16 | Sin categorías | P-17 | Cliente | E3 | W1 |
| R17 | No se elimina con responsables, con actividad registrada o terminada | P-13, P-03; S-28; A-02 | Cliente y supuesto | E3 | M14 |
| R18 | Sin edición simultánea entre administradores | P-13 (mecanismo S-17; A-17) | Cliente | E3 | M14 |
| R19 | Terminada: archivada, nadie la borra | P-03, P-32 | Cliente | E3, E7 | M13, M14 |
| R20 | Uno o varios responsables, sin principal | [DESC], P-22 | Fuente y cliente | E4 | M6, W2 |
| R21 | Checklist compartido | S-05 (P-18); A-19 | Supuesto | E4 | M6 |
| R22 | El administrador cambia responsables de tarea no terminada; conserva R17 y el inicio válido; estado con R35 | S-07 (P-20, P-35), S-25; A-20; [EQUIPO] | Supuesto original y acuerdo del equipo | E4 | S2 |
| R23 | Todos los pasos obligatorios | P-12 | Cliente | E5 | M9 |
| R24 | Quién marcó cada paso y hora de finalización; hora de cada paso es supuesto | P-18, P-32; S-20; A-24 | Cliente y supuesto | E5, E7 | M10, S4 |
| R25 | El estudiante confirma, solo con todos los pasos marcados | P-25, P-12 ([DESC] como contexto) | Cliente | E5 | M9 |
| R26 | Basta que confirme un responsable | S-06 (P-19); A-19 | Supuesto | E5 | M9 |
| R27 | Observaciones de ejecución del estudiante, independientes de las indicaciones administrativas | [DESC], R42; [EQUIPO] | Fuente y acuerdo del equipo | E5 | M8 |
| R28a | La confirmación del estudiante termina la tarea | P-27 | Cliente | E5 | M9 |
| R28b | Sin aprobación del administrador | S-24 (P-27); A-19 | Supuesto | E5 | W4 |
| R29 | Tarea terminada no editable | S-11 (P-26); A-19 | Supuesto | E7 | M13 |
| R30 | Vencida visible; edición y confirmación tras el plazo solo con inicio válido persistente y compartido | P-35; S-19, S-07; A-14, A-20; [DEMO], [PROFESOR], [EQUIPO] | Visibilidad del cliente, condición del profesor e implementación del equipo | E5 | M8, M9, S2 |
| R31 | Cinco estados | P-23 | Cliente | E6 | M11 |
| R32 | «En ejecución» | S-08 (P-24, P-23); A-16 | Supuesto | E6 | M11 |
| R33 | «Por vencer»: 30 min antes hasta justo antes de la hora límite | S-09 (P-49); A-05 | Supuesto | E6 | M11 |
| R34 | Pasa sola a «vencida» | P-34 (instante exacto: S-09) | Cliente | E6 | M11 |
| R35 | Precedencia del estado (no es el orden del tablero, R37) | S-25 (P-23, P-34); A-15 | Supuesto | E6 | M11 |
| R36 | Tablero como inicio del administrador, con tarjetas | P-31 | Cliente | E6 | M12 |
| R37 | Orden por estado; «por vencer» por fecha, más cercana primero es supuesto | P-23, P-34, P-37; S-25; A-15 | Cliente y supuesto | E6 | M12 |
| R38 | Alerta visual arriba para lo por vencer | P-33 | Cliente | E6 | M12 |
| R39 | Responsable y quién marcó cada paso; «Sin responsables» en cualquier estado | P-18, P-29, P-32; S-25 | Cliente y supuesto | E6, E7 | M10, M12 |
| R40 | Diseño móvil primero | P-39 | Cliente | E5 | M15 |
| R41 | Identidad «Señal Neón» como guía; adaptaciones pendientes | P-43, P-44, AC-01; A-10, A-12 | Cliente y aclaración | E9 | M16 |
| R42 | Acciones separadas, inicio si se guarda la primera marca válida y conservación de cambios de otros responsables | [DESC], P-25, P-12; S-30; A-19; D1, R30; [EQUIPO] | Fuente, cliente, supuesto y acuerdo del equipo | E5 | M8, M9 |
| R43 | Error y reintento recuperable; sin sincronización; rechazo por pérdida de asignación, confirmación previa o vencimiento sin inicio válido | S-31 (P-40, P-41); R30; A-08; [PROFESOR] | Supuesto y aclaración del profesor | E5 | M8, M9 |
| R44 | Siempre existe un super admin | P-01; S-26; A-01 | Cliente y supuesto | E2 | M2, M3 |
| R45 | Tareas no terminadas de un estudiante eliminado: reasignables; estado con R35 | P-03; S-32 (P-02), S-25; A-20 | Cliente y supuesto | E2, E4 | M3, M6, M13 |
| R46 | Cada estudiante desmarca solo sus pasos; autoría conservada | P-18; S-29; A-19 | Cliente y supuesto | E5 | M8, M10 |
| R47 | Administradores no marcan ni confirman | [DESC] (deducida); S-27; A-01 | Supuesto | E5, E2 | M9 |
