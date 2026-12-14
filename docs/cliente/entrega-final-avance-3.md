# Interact2Hack · Entrega del Avance 3

[Abrir la aplicación](https://interact2hack-demo.vercel.app) · [Repositorio en main](https://github.com/Mjmaria27/Interact2Hack/tree/main) · [Versión evaluada](https://github.com/Mjmaria27/Interact2Hack/tree/cae0451)

Interact2Hack ayuda a coordinar al equipo de un hackathon. El administrador asigna responsabilidades y consulta el avance. Cada estudiante registra su trabajo y confirma cuándo terminó. Guardar el progreso permite continuar después, incluso tras recargar la página.

## Demostración en dos sesiones

Usar dos perfiles de navegador separados y cuentas autorizadas. Mantener las credenciales fuera de la presentación. Acordar con el equipo una tarea de demostración identificable antes de crearla.

1. **Administrador.** Iniciar sesión, mostrar el tablero, crear una tarea con plazo y pasos, y asignarla al estudiante.
2. **Estudiante.** Abrir la asignación, marcar un paso y guardar. Recargar para comprobar que la marca persiste y que guardar no da por terminada la tarea.
3. **Estudiante.** Completar los pasos restantes y confirmar. El sistema conserva la autoría y solo permite retirar las marcas propias mientras la tarea admite cambios.
4. **Administrador.** Actualizar el tablero, localizar la tarea en «Terminadas» y consultar el detalle.
5. **Conversación con el cliente.** Preguntar cómo recuperar el acceso durante el evento y si debe permitirse ampliar plazos vencidos. Registrar la pantalla, observación, prioridad y acuerdo. [Preguntas del PRD](../prd/PRD.md).

## Implementación y trazabilidad

La aplicación utiliza Next.js, React y TypeScript. Supabase proporciona autenticación y PostgreSQL con políticas de seguridad por fila y funciones transaccionales. Vercel aloja la versión publicada. Pau aprobó adoptar el proyecto independiente `interact2hack-demox` como base definitiva, según confirmó el operador. El entorno anterior quedó intacto.

| Entrega | Evidencias |
| --- | --- |
| Checklist, permisos, observaciones y confirmación | [SPEC-08](../specs/SPEC-08.md) · [Issue #14](https://github.com/Mjmaria27/Interact2Hack/issues/14) · [PR #26 a main](https://github.com/Mjmaria27/Interact2Hack/pull/26) |
| Integración, acceso y publicación | [SPEC-09](../specs/SPEC-09.md) · [Issue #15](https://github.com/Mjmaria27/Interact2Hack/issues/15) · [PR #27 a SPEC-08](https://github.com/Mjmaria27/Interact2Hack/pull/27) |

Ambos PR se fusionaron. El árbol de archivos de `cae0451` coincide con el de `faba27e`, correspondiente a la versión funcional publicada.

## Resultados registrados

| Comprobación | Resultado y alcance |
| --- | --- |
| Calidad y compilación | Pasaron ESLint, TypeScript, build de producción y 154 pruebas unitarias. El build avisó sobre la fuente de respaldo de Big Shoulders. |
| Base de datos aislada | Pasaron 13 pruebas de integración SPEC-08, 27 de regresión y las [comprobaciones SQL de permisos y plazos](../../tests/sql/spec-08-permisos-y-plazo.sql). La [suite concurrente](../../tests/integration/ejecucion-concurrente.test.ts) cubrió autoría, conflictos, reversión y cierre único. |
| Producción, validación manual del operador | Ambos roles iniciaron sesión. El administrador creó y asignó la tarea. El estudiante la consultó, marcó pasos, guardó, recargó y comprobó la persistencia. Tras la confirmación, el administrador comprobó el estado terminado. |
| Pantallas estrechas | En Chrome se probó el checklist con respuestas simuladas a 320 y 360 px. En el login publicado a 360 px emulados se verificaron el ancho, el logo y el control de visibilidad de la contraseña. |

## Correcciones y límites de la evidencia

- Se corrigió el host de Supabase en Vercel y se diferenciaron errores de acceso. El logotipo público responde con HTTP 200 tras excluir su ruta del proxy.
- El formulario usa identificadores iniciales estables y el estado de vencimiento del servidor. El error React #418 se reprodujo al alterar el HTML antes de hidratar. En Chrome limpio no apareció durante el acceso público. La causa en el navegador original sigue sin identificar.
- Quedan por comprobar el recorrido completo en un teléfono físico y la accesibilidad con lector de pantalla, teclado, zoom y contraste.
- Falta acreditar la fecha de las revisiones previas al PR #26 y completar la relación entre especificaciones, revisiones y PR, en particular para [la vista del estudiante](https://github.com/Mjmaria27/Interact2Hack/pull/25).
- El equipo debe confirmar quién presenta y quién registra los comentarios. La distribución sugerida en SPEC-09 es una propuesta.
