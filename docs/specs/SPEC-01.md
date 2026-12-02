# SPEC-01 · Configurar base técnica del proyecto

**Issue:** #7 · **Responsable:** María Paula Baca · **Rama:** `feat/spec-01-base-tecnica`

**Leyenda:** [REQ] requisito del PRD v0.4; [PROP] decisión técnica del equipo. Ninguna decisión técnica proviene del cliente ni del profesor.

## Objetivo
Dejar un proyecto Next.js que arranca y compila, sobre el que las specs siguientes construyan. No implementa funcionalidad.

## Dirección técnica aprobada [PROP]
Next.js (App Router) y TypeScript; Supabase (PostgreSQL y Auth) con RLS; CSS plano con los tokens de `DESIGN.md`; Vitest; Vercel (sujeto a las condiciones del plan gratuito). npm como gestor de paquetes. Español en dominio e interfaz; inglés en infraestructura.

## Alcance
- Inicialización de Next.js (App Router) y TypeScript estricto, con alias `@/*` → `src/*`.
- Dependencias básicas: `next`, `react`, `react-dom`; en desarrollo `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `eslint`, `eslint-config-next`.
- Scripts `dev`, `build`, `start`, `lint`, `typecheck`.
- ESLint, `.gitignore`, `.env.example` sin secretos, `README.md`.
- Página inicial mínima («Interact2Hack Staff») y `globals.css` mínimo, sin tokens ni diseño definitivo.
- Esta especificación.

## Exclusiones
| Tema | Spec |
|---|---|
| Hook de revisión | SPEC-02 (#8) |
| Tokens definitivos y componentes | SPEC-03 (#9) |
| Autenticación, Supabase, migraciones, RLS, permisos | SPEC-04 (#10) |
| Lógica de estados y tablero del administrador | SPEC-05 (#11) |
| Crear y asignar tareas | SPEC-06 (#12) |
| Vista móvil del estudiante | SPEC-07 (#13) |
| Checklist y confirmación | SPEC-08 (#14) |
| Integración, pruebas, CI y publicación | SPEC-09 (#15) |

Las carpetas (`src/domain`, `src/server`, `db`, `tests`) se crean cuando la spec correspondiente las necesite.

## Criterios de aceptación
1. `npm ci` desde un clon limpio termina sin errores, sin dependencias fuera del alcance.
2. `npm run dev` arranca y la página inicial responde.
3. `npm run lint`, `npm run typecheck` y `npm run build` terminan sin errores.
4. `.env.example` no contiene secretos y `.env*` (salvo el ejemplo) está ignorado por Git.
5. Un compañero puede clonar y ejecutar el proyecto siguiendo solo el README.
6. No hay autenticación, Supabase, migraciones, RLS, permisos, lógica de estados, tokens definitivos ni componentes.
7. La documentación existente (`docs/`, `DESIGN.md`) no se modifica.

## Consideraciones para specs posteriores [PROP]
- **SPEC-04:** no guardar contraseñas de demostración en `seed.sql` ni en Git; no asumir que Supabase SSR usa solo cookies httpOnly (verificar el mecanismo real); preservar la autoría histórica de los pasos al eliminar un usuario (R10, R46); garantizar integridad y concurrencia en la base de datos y no solo en la interfaz (R17, R18, R19, R42, R44); RLS y permisos por rol.
- **SPEC-03:** respetar las decisiones D-01 a D-23 de `DESIGN.md` vigente, sujetas a su corrección documental.
- **SPEC-09:** verificar las condiciones de Vercel y GitHub Actions para el repositorio privado.
