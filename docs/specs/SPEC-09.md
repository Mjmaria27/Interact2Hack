# SPEC-09 · Integración y demostración del Avance 3

13 de diciembre de 2026 · [Issue #15](https://github.com/Mjmaria27/Interact2Hack/issues/15) · [Aplicación publicada](https://interact2hack-demo.vercel.app)

## Objetivo y alcance

Mostrar al cliente el ciclo de una tarea del hackathon, desde la asignación hasta la confirmación del estudiante y la revisión del administrador. Recoger comentarios sobre acceso, plazos y seguimiento.

La rama `test/avance-3-integration` parte de `e7e6466` de [SPEC-08](SPEC-08.md) ([PR #26](https://github.com/Mjmaria27/Interact2Hack/pull/26)). La integración sigue pendiente. El historial registra aportes de María Paula Baca y Carlos Aluisa. La vista de estudiante se incorporó en el [PR #25](https://github.com/Mjmaria27/Interact2Hack/pull/25). Falta localizar la ficha de SPEC-07 en esta rama y comprobar la cobertura de revisiones de todas las especificaciones.

## Infraestructura

Vercel sirve la aplicación Next.js desde `carlitosusfq/interact2hack-demo`. La publicación se hizo por CLI. Production usa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` del proyecto independiente `interact2hack-demox`, con migraciones 01–04, registro público desactivado y dos cuentas vinculadas a perfiles. Entregar el acceso por un canal privado.

El Supabase compartido de Pau quedó intacto. Esta demostración no acredita una migración de ese entorno. Antes de aplicar allí la migración 04 sigue pendiente el ensayo con respaldo restaurado descrito en SPEC-08.

## Validación manual del operador en producción

1. El administrador inició sesión, creó una tarea y la asignó.
2. El estudiante inició sesión, consultó la tarea, marcó pasos y guardó el avance.
3. Tras recargar, el avance persistió. El estudiante confirmó la tarea.
4. El administrador comprobó que aparecía terminada.

Para repetir la demostración, usar dos sesiones separadas y una tarea ficticia como «Preparar la mesa de acreditación», con los pasos «Colocar señalética» y «Ordenar credenciales».

## Correcciones y evidencia automatizada

- **Acceso.** Una letra duplicada en el host de Production provocaba `ENOTFOUND`. Se reemplazó la URL y se verificaron ambas variables contra la configuración funcional. La acción distingue formato, credenciales, indisponibilidad y fallo de lectura del perfil sin registrar datos de sesión. Se probaron nueve escenarios simulados durante el diagnóstico.
- **Logotipo.** El proxy redirigía el PNG al login. Tras excluir esa ruta, el dominio publicado devolvió HTTP 200 e `image/png` sin redirección. Sin sesión, `/admin`, `/estudiante` y `/cuenta` redirigieron a `/login` con 307.
- **Hidratación.** El formulario usa identificadores iniciales estables y el estado de vencimiento calculado en el servidor. Con un reloj simulado, el HTML inicial coincidió a ambos lados del vencimiento al mantener las mismas propiedades. Chrome limpio no reprodujo #418 en el acceso publicado. Una alteración simulada del DOM antes de hidratar reprodujo el código localmente. La causa en el navegador original sigue sin confirmar.
- **Cierre local.** Pasaron `npm run lint`, `npm run typecheck`, `npm test` (154 pruebas en 10 archivos) y `npm run build`. Persiste una advertencia sobre la fuente alternativa de Big Shoulders. No se repitieron las suites SQL ni de integración de SPEC-08.
- **Móvil.** En Chrome con 360 px emulados, el login publicado ocupó 360 px sin desbordamiento horizontal, cargó el logo y respondió al control de visibilidad de contraseña. Quedan pendientes el recorrido autenticado en dispositivos reales y la revisión de accesibilidad con teclado, lector de pantalla, zoom y contraste.

## Presentación y preguntas al cliente

Propuesta pendiente de acuerdo del equipo. Carlos Aluisa presenta el flujo y María Paula Baca registra por cada comentario la pantalla, el problema, la prioridad y el acuerdo.

Preguntas del [PRD](../prd/PRD.md) para la sesión

- **A-03.** ¿Cuánto debe durar la sesión y cómo se entregan o recuperan las credenciales durante el evento?
- **A-06.** ¿Se permite crear una tarea ya vencida o ampliar su plazo una vez vencida? ¿Qué estado debe mostrarse al ampliarlo?
