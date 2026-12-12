# Validación local y desechable de SPEC-08

La suite acepta exclusivamente una URL HTTP o HTTPS con host explícito `localhost`, `127.0.0.1` o `[::1]`. `SPEC08_TEST_AISLADO=1` activa los casos y mantiene esa restricción. El cliente también comprueba el origen de cada solicitud y rechaza redirecciones. El lanzador usa un stack nuevo con un identificador único, en un directorio temporal fuera del repositorio.

## Requisitos

- Docker Desktop para Windows, iniciado con contenedores Linux y un contexto local. Completar los requisitos de virtualización y del backend WSL 2 o Hyper-V de Docker Desktop.
- Supabase CLI como ejecutable en el `PATH`. Usar una versión actual que muestre `API_URL` y `PUBLISHABLE_KEY` en `supabase status -o json` y admita las variables de configuración del stack.
- Node.js 24 y las dependencias de desarrollo del repositorio, incluido Vitest. El lanzador usa el Vitest instalado en el repositorio, sin descargar paquetes.

Después de instalar las herramientas, comprobarlas desde Git Bash:

```bash
docker info --format '{{.OSType}}'
supabase --version
node --version
```

## Ejecutar la integración y las regresiones

Desde la raíz del repositorio:

```bash
node tests/integration/ejecutar-spec08-local.mjs
```

Con autorización para descargar la CLI en la caché de npm, también puede ejecutarse desde Git Bash sin instalarla globalmente:

```bash
npx --yes --package=supabase@3.6.0 -c 'node tests/integration/ejecutar-spec08-local.mjs'
```

El lanzador verifica Docker y la CLI, elige puertos libres y crea una red Docker exclusiva enlazada a loopback. Inicia el stack con las tres primeras migraciones y crea por Auth local dos administradores, un superadministrador y tres estudiantes. Genera una contraseña de prueba en memoria y usa solo la clave publicable del stack. Carga sus perfiles y la tarea histórica en el contenedor local mediante [el fixture SQL](../sql/spec-08-fixture-local.sql). La marca histórica se guarda con el esquema anterior, de modo que al aplicar la cuarta migración se preservan la actividad y la autoría y `iniciada_en` queda nulo.

Después aplica la cuarta migración al stack temporal, ejecuta las comprobaciones SQL y lanza los casos de SPEC-08 y las regresiones de usuarios, tablero y administración con el mismo origen local. Los demás casos crean sus propias tareas. En el cierre se intenta detener solo ese stack y retirar su red, también si falla una prueba. El lanzador deja el directorio y los volúmenes para diagnóstico. Si se interrumpe o falla la parada, ejecutar `supabase stop` desde el directorio temporal que indique el lanzador.

La configuración de Vitest y el lanzador funcionan sin `.env.local`, claves de servicio ni enlaces a proyectos hospedados. Para comprobar que se descubren los casos mientras se mantiene la ejecución desactivada:

```bash
SPEC08_TEST_AISLADO=0 node node_modules/vitest/vitest.mjs run --config tests/integration/spec08.vitest.config.mts
```

La [regresión SQL complementaria](../sql/spec-08-permisos-y-plazo.sql) comprueba privilegios efectivos, la ruta de búsqueda de las funciones, el instante exacto de vencimiento y la adquisición, renovación y liberación del bloqueo administrativo. Las pruebas con sesiones concurrentes requieren el stack completo con Auth y PostgREST.

## Alcance administrativo

La suite comprueba `actualizar_tarea_admin` al adelantar el plazo, reasignar y editar en paralelo con el estudiante. También cubre R18, la reversión de una edición inválida y el rechazo de escrituras directas. La baja simultánea de un perfil con tareas múltiples y un fallo artificial al final de la escritura administrativa requieren escenarios de integración adicionales.
