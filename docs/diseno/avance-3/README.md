# Interact2Hack · Rediseño del Avance 3

Las capturas corresponden al build de producción servido en local, con cuentas y tareas de prueba de un Supabase desechable. Los datos de las imágenes no pertenecen al entorno publicado.

| Referencia | Escritorio (1440 px) | Teléfono emulado (360 px) |
| --- | --- | --- |
| dislogin.html | [Acceso](login1440.png) | [Acceso](login360.png) |
| disadmin.html | [Tablero](tablero1440.png) | [Tablero](tablero360.png) · [Formulario](crear360.png) |
| disestud.html, V5 | [Bandeja y detalle](espacio1440.png) | [Bandeja](lista360.png) · [Detalle](espacio360.png) |

## Decisiones de implementación

- El login usa la acción de Supabase existente. Solo la visibilidad de la contraseña se controla en el navegador. Se excluyeron los accesos simulados y el almacenamiento local de las referencias.
- El administrador puede filtrar por estado, descripción, lugar y responsable. El tablero, la lista completa y los estudiantes se navegan mediante la ruta de administración. Crear, editar y ver detalles conservan sus URL de Next.js en lugar de los diálogos simulados. Así se mantienen los enlaces directos y el bloqueo de edición.
- El aviso conserva el umbral de 30 minutos de la aplicación. Las referencias usan umbrales distintos. La bandeja del estudiante usa dos columnas en escritorio y alterna lista y detalle hasta 800 px. Se mantienen los controles de autoría, vencimiento, confirmación y recuperación de conflictos de SPEC-08.
- El formulario usa el calendario nativo y selectores de 24 horas. El valor de `vence` conserva el formato local de Ecuador hasta la conversión del servidor. Los minutos avanzan de cinco en cinco e incluyen el minuto anterior si está fuera de la serie. El calendario y el formato visual de fecha dependen del navegador y del sistema.
- Las acciones de alta y edición validan `lugar` en el servidor. Los valores permitidos son Hall Principal, Teatro Calderon de la Barca y Teatro Casa Blanca. Un valor histórico solo se permite si corresponde a esa misma tarea. El esquema y las RPC permanecen intactos.

## Validación

1. Pasaron `npm run lint`, `npm run typecheck`, `npm test` (157 unitarias) y `npm run build`. Next.js avisó que no pudo generar la fuente de respaldo de Big Shoulders.
2. El lanzador de [SPEC-08](../../../tests/integration/SPEC-08.md) se adaptó temporalmente para mantener el entorno local durante las pruebas de navegador. Pasaron 40 pruebas de integración y regresión, además de las comprobaciones SQL de permisos, plazos y bloqueo. La [regresión de navegador](../../../tests/browser/spec08-interaccion.mjs) cubrió teclado, conflictos, recuperación, confirmación y renovación del bloqueo.
3. En Chrome con zona horaria de Tokio se inició sesión con ambos roles en Auth local. Se creó una tarea para el 31 de diciembre de 2028 a las 23:55 de Ecuador y se editó al 2 de enero de 2029 a las 14:35. Se verificó el lugar y la hora en la vista del estudiante. Se guardaron pasos y observaciones, se recargó, se canceló el diálogo con Escape y después se confirmó la tarea. El administrador comprobó el estado terminado.
4. Una tarea de prueba conservó un lugar anterior y la hora 10:07 al editar su descripción. Después se reemplazó el lugar por una opción del catálogo.
5. Se comprobaron anchos de 320, 360, 768 y 1440 px en Chrome. No se observaron desbordamientos horizontales, imágenes rotas ni errores de hidratación en el recorrido. Se comprobaron etiquetas, visibilidad de contraseña y descarte de borradores. Quedan fuera de esta validación los dispositivos físicos, otros motores de navegador y una auditoría completa con lector de pantalla.
