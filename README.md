# Interact2Hack Staff

Plataforma de coordinación del staff de Interact2Hack. Los requisitos están en `docs/prd/PRD.md` y el sistema de diseño en `DESIGN.md`.

Estado: base técnica (SPEC-01) y autenticación, base de datos y permisos (SPEC-04, #10). El tablero y las tareas llegan en las specs siguientes.

## Requisitos
- Node.js 20.9 o superior (se probó con Node 24) y npm.

## Instalación y ejecución
```bash
npm ci            # instala exactamente lo del package-lock.json
npm run dev       # desarrollo en http://localhost:3000
```

## Scripts
| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm start` | Sirve la compilación (requiere `npm run build`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificación de tipos (`tsc --noEmit`) |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run test:integration` | Pruebas reales contra Supabase (se omiten sin configuración) |
| `npm run db:seed` | Crea las cuentas de demostración (usa `.env.local`) |

## Configurar Supabase (una vez por proyecto)
1. Cree un proyecto en https://supabase.com (plan gratuito). Para pruebas use un proyecto aparte del de datos reales.
2. En el **SQL Editor**, ejecute **en orden** los archivos de `supabase/migrations/`: `..._esquema.sql`, `..._funciones_triggers.sql` y `..._rls.sql`.
3. Copie `.env.example` a `.env.local` y complete: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings > API), `SUPABASE_SERVICE_ROLE_KEY` y `DEMO_PASSWORD` (mínimo 12 caracteres). `.env.local` está ignorado por Git: **nunca** suba claves ni contraseñas.
4. Cree las cuentas de demostración: `npm run db:seed` (superadmin@, admin@, admin2@, estudiante1@ y estudiante2@ `interact2hack.test`, todas con `DEMO_PASSWORD`).
5. `npm run dev` y entre en http://localhost:3000/login.
6. Pruebas reales (opcional, proyecto de pruebas): `npm run test:integration`. Dejan tareas de prueba, porque las tareas con actividad o terminadas no se pueden borrar (R17, R19).

La clave `SUPABASE_SERVICE_ROLE_KEY` solo la usa `npm run db:seed`; la app no la usa y no debe tener prefijo `NEXT_PUBLIC_`. Comprobar la configuración de Supabase Auth: desactive el registro público («Allow new users to sign up») en Authentication > Sign In / Providers, porque las cuentas las crea un administrador (R1).

## Estructura
- `src/app/`: rutas (`/login`, `/cuenta`, marcadores `/admin` y `/estudiante`) y estilos mínimos.
- `src/proxy.ts` y `src/server/`: renovación de sesión, cliente Supabase y comprobación de rol.
- `src/domain/`: tipos y reglas de permisos puras.
- `supabase/migrations/`: esquema, triggers de integridad y RLS.
- `tests/`: pruebas unitarias y de integración.
- `docs/`: PRD, documentos del cliente, diseño y especificaciones (`docs/specs/`).

Alias de importación: `@/*` → `src/*`.
