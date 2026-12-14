# Notificaciones y perfil del administrador

WebKit de Playwright en Windows, con HTTPS y Supabase local aislado. Las cuentas y tareas son de prueba. Los anchos son emulados. Falta la comprobación en Safari de un iPhone físico, incluida su barra inferior dinámica.

| Acción | Móvil (390 px) | Escritorio (1440 px) |
| --- | --- | --- |
| Mi cuenta | ![Mi cuenta en móvil](avatar390.png) | ![Mi cuenta en escritorio](avatar1440.png) |
| Crear tarea | ![Crear tarea en móvil](creacion390.png) | ![Crear tarea en escritorio](creacion1440.png) |
| Editar tarea | ![Editar tarea en móvil](edicion390.png) | ![Editar tarea en escritorio](edicion1440.png) |
| Guardar avance | ![Guardar avance en móvil](avance390.png) | ![Guardar avance en escritorio](avance1440.png) |
| Confirmación definitiva | ![Confirmación definitiva en móvil](cierre390.png) | ![Confirmación definitiva en escritorio](cierre1440.png) |

## Comprobaciones

- ESLint, TypeScript y build de producción aprobados. Next.js advierte sobre la fuente de respaldo de Big Shoulders.
- 157 pruebas unitarias y 40 de integración y regresión aprobadas. También pasaron las comprobaciones SQL locales de permisos, plazos y bloqueo administrativo.
- En WebKit se abrió Mi cuenta con Enter, se rechazó un formulario vacío y se comprobó que la antigua URL de éxito por sí sola ya no activa el aviso de creación. Se creó una tarea, se editó su lugar y horario y se comprobó el detalle actualizado.
- Se verificó un único aviso temporal por éxito. El guardado de pasos y observaciones persistió al recargar, sin confeti ni redirección. La confirmación definitiva conservó la celebración y el retorno a Mis tareas.
- Se midieron la anchura de la página y los límites de avisos, botones y enlaces a 320, 360, 390, 768 y 1440 px. No se observaron solapamientos ni errores de hidratación. Se repitió el guardado en cada ancho con el botón Confirmar tarea visible.
- En Chrome, las pruebas de navegador cubrieron espera de respuesta, conflicto sin éxito, recuperación, temporización, uso del teclado, confirmación, vencimiento y bloqueo de edición.

### Guardado en pantalla estrecha (320 × 568)

![Avance guardado y botón Confirmar tarea completamente visible](guardar320.png)
