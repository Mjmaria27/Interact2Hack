# SPEC-04 · Autenticación, base de datos y permisos

**Issue:** #10 · **Rama:** `feat/spec-04-auth-database` · **Depende de:** SPEC-01 · **No depende de:** SPEC-03 (diseño)

**Leyenda:** [REQ] requisito del PRD v0.4; [SUP] supuesto S-xx del PRD (provisional, no aprobado por el cliente); [PROP] decisión técnica del equipo. Los criterios del Issue #10 no estaban disponibles para el agente (sin acceso a GitHub CLI): esta spec se deriva del PRD y de la descripción de la tarea.

## Objetivo
Dejar la autenticación, el esquema de datos y los permisos listos para SPEC-05 a SPEC-08, con las reglas del PRD aplicadas **en la base de datos** (RLS, restricciones y triggers) y no solo en la interfaz.

## Alcance
- Supabase para Next.js (`@supabase/ssr`, clave publicable, sin `service_role` en la app).
- Inicio y cierre de sesión (R1), sin registro público. Sesión en cookies que la app configura como `httpOnly`, `sameSite=lax` y `secure` en producción [PROP]; no se asume el valor por defecto de la librería.
- Protección de rutas: `src/proxy.ts` (renueva sesión y redirige a `/login`) y comprobación de sesión y rol en cada página y acción (`src/server/auth.ts`). El proxy es solo la primera barrera.
- Perfiles y permisos de super admin, administrador y estudiante (R6, R8, R9, R44, R47).
- Migraciones versionadas en `supabase/migrations/`: usuarios, tareas, responsables, pasos del checklist y bloqueos de edición.
- Contratos reutilizables: `src/domain/tipos.ts` (tipos) y `src/domain/permisos.ts` (reglas puras).
- Interfaz provisional mínima: `/login`, `/cuenta` y marcadores `/admin` y `/estudiante` para probar protección por rol.
- Script `scripts/seed-demo.mjs` para crear cuentas de demostración (uso local).

## Reglas del PRD aplicadas
| Regla | Dónde se aplica |
|---|---|
| R1 acceso solo con sesión; R2 nombre y correo | proxy, `requerirSesion`; tabla `perfiles` |
| R6 tres perfiles; R8 super admin gestiona administradores [S-01]; R44 último super admin [S-26] | enum `rol_usuario`; políticas RLS de `perfiles`; trigger `perfiles_guard` (con advisory lock para concurrencia) |
| R9 el estudiante solo ve sus tareas [S-33] | RLS (`es_responsable`) |
| R10, R45, R46 historial y autoría al eliminar un estudiante [S-29, S-32] | baja lógica (`eliminado_en`), claves `on delete restrict`, `marcado_por_nombre`; trigger `perfiles_baja` |
| R13 datos de la tarea; lugar obligatorio [S-35]; mínimo un paso [S-34]; R14 sin responsables [S-23] | restricciones `not null`; trigger diferido `tareas_con_pasos`; función `crear_tarea` (atómica) |
| R17, D1 eliminación y actividad registrada [S-28]; R19 terminada no se borra | trigger `tareas_delete`; `tiene_actividad` solo la fija el trigger de pasos y no se revierte |
| R18 edición simultánea [S-17] | tabla `tarea_bloqueos` y funciones `adquirir/liberar_bloqueo_tarea`; el trigger exige el bloqueo para editar datos |
| R20, R22 responsables | RLS (solo administradores); trigger `responsables_guard` |
| R23, R25, R26 confirmación [S-06]; R47 los administradores no marcan ni confirman [S-27] | trigger `tareas_update` (todos los pasos marcados, responsable estudiante) |
| R29 terminada no editable [S-11] | triggers de tareas y pasos |
| R42, R43, R46 guardar por paso, responsables actuales, desmarcar solo lo propio [S-29, S-30, S-31] | una fila por paso; trigger `pasos_guard` |

El estado de la tarea (R31–R35) **no** se almacena: se calcula en SPEC-05.

**Adenda SPEC-08.** La actividad de D1 que protege contra eliminación y la habilidad de continuar después del vencimiento tienen propósitos distintos. El esquema original conserva `tiene_actividad`; falta persistir el inicio válido, condicionar las escrituras al plazo y separar `indicaciones_admin` de `observaciones`. Las políticas y triggers de la entrega original siguen siendo la base sobre la que se implementará el [contrato SPEC-06/SPEC-08](SPEC-08.md#contrato-compartido-con-spec-06).

## Criterios de aceptación
1. Con migraciones aplicadas y cuentas demo creadas, se puede iniciar y cerrar sesión; `/login` rechaza credenciales inválidas con un mensaje genérico.
2. Sin sesión, `/`, `/admin`, `/estudiante` y `/cuenta` redirigen a `/login`. Un estudiante no entra a `/admin` y un administrador no entra a `/estudiante`.
3. No existe ruta de registro público.
4. RLS: sin sesión no se lee ninguna tabla; el estudiante solo ve sus tareas y su perfil; el administrador no crea cuentas de administrador; el estudiante no crea tareas.
5. Integridad: no se elimina una tarea con responsables, con actividad registrada ni terminada; una tarea terminada no se edita; no se confirma con pasos sin marcar; los administradores no marcan ni confirman; cada estudiante solo desmarca sus pasos; un no responsable no marca; dos administradores no editan a la vez; no se degrada ni elimina al último super admin.
6. La clave `service_role` no se usa en la app ni se expone al navegador; no hay secretos en Git.
7. Pruebas unitarias (Vitest), `lint`, `typecheck` y `build` terminan con código 0.
8. Pruebas de integración contra Supabase real: ejecutadas **solo** cuando el equipo haya configurado un proyecto (ver README); hasta entonces su resultado es *no ejecutadas* y no se declaran aprobadas.

## Exclusiones
Tablero y estados (SPEC-05), crear y asignar tareas desde la interfaz (SPEC-06), vista del estudiante (SPEC-07), checklist y confirmación en la interfaz (SPEC-08), sistema de diseño (SPEC-03), CI y publicación (SPEC-09), gestión de usuarios desde la interfaz (M3, fuera del subconjunto S-22), recuperación de contraseña (S-04, C5).

## Decisiones técnicas [PROP] y limitaciones
- **`service_role`:** no lo usa la app. Solo el script `db:seed` (local, una vez) lo lee de `.env.local`. Las cuentas de usuarios se crearán con un flujo de servidor en una spec posterior.
- **Sin contraseñas en Git:** el seed lee `DEMO_PASSWORD` del entorno; ni el SQL ni el repositorio guardan contraseñas.
- **Baja de estudiantes:** lógica. El perfil conserva su autoría; el login se bloquea porque la app exige un perfil activo. Queda pendiente decidir cuándo se borra la cuenta de Supabase Auth.
- **Actores en SQL:** las invariantes se aplican siempre; las comprobaciones por actor solo con sesión de usuario. `service_role` omite RLS pero no las invariantes.
- **Operaciones rechazadas por RLS:** una actualización que RLS filtra no da error, afecta 0 filas; el código cliente debe tratar «0 filas» como rechazo (R43).
- **Duración del bloqueo de edición:** 5 minutos (propuesta técnica, no requisito).
- **Migraciones:** se aplican en orden desde el editor SQL de Supabase. Usar la CLI de Supabase requiere autorización previa del equipo.
- **Correcciones abiertas del PRD** (A-02 edición de pasos ya iniciados, A-06, A-14, etc.) no se resuelven aquí; no se inventaron reglas para ellas.

## Resultados de verificación (2 de diciembre de 2026)
Entorno: proyecto Supabase de desarrollo (plan Free, East US/Ohio), claves nuevas `sb_publishable_` y `sb_secret_` (sin claves legacy). Registro público desactivado (`disable_signup: true`, consultado a la API de Auth antes del seed). Migraciones `000001` a `000003` aplicadas manualmente en el SQL Editor sin errores; no hizo falta ninguna migración correctiva.

| Verificación | Resultado |
|---|---|
| `npm run db:seed` (5 cuentas demo, claves nuevas) | Aprobada |
| `npm test` (unitarias) | 17 de 17 aprobadas |
| `npm run test:integration` (Supabase real) | 10 de 10 ejecutadas y aprobadas (ninguna omitida) |
| Motivo de los rechazos (comprobación manual con mensajes) | Correcto: R17, R47, R46, R18, D1 y confirmación con pasos sin marcar fallan por la regla esperada y no por otra causa |
| Autoría falsa (estudiante marca enviando otro `marcado_por`) | Neutralizada: el trigger registra al usuario autenticado |
| Login real en la app (administrador, estudiante, super admin) | Aprobado: redirige a su área; credenciales malas dan 303 a `/login?error=credenciales` sin cookies |
| Protección por perfil | Aprobada: el estudiante no entra a `/admin` y administrador y super admin no entran a `/estudiante` (redirigen a su área) |
| Cierre de sesión | Aprobado (redirige a `/login` y limpia cookies) |
| Cookies de sesión con `@supabase/ssr` | `HttpOnly` y `SameSite=Lax` verificados; `Secure` es `false` solo en desarrollo (el código lo activa si `NODE_ENV=production`; **no verificado en producción**) |
| `lint`, `typecheck`, `build` | Aprobados (sin cambios de código desde la última ejecución) |

### Limitaciones y pendientes
- **No verificado:** el atributo `Secure` en producción (SPEC-09), el comportamiento con varias sesiones concurrentes y la expiración real de la sesión (A-03).
- **Datos de prueba:** las pruebas de integración dejan tareas de prueba en el proyecto (las tareas con actividad o terminadas no se pueden borrar por diseño, R17 y R19). Los datos son solo de prueba.
- **La prueba R44** solo actúa si hay un único super admin activo; con varios se omite el contenido para no dañar datos.
- Las pruebas de integración tratan «0 filas afectadas» y «error» como rechazo; el motivo concreto se comprobó aparte para los casos principales.
