# Interact2Hack Staff

Plataforma de coordinación del staff de Interact2Hack. Los requisitos están en `docs/prd/PRD.md` y el sistema de diseño en `DESIGN.md`.

Estado: base técnica (SPEC-01, #7). Aún no hay autenticación, base de datos ni funcionalidad.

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

## Variables de entorno
Copie `.env.example` a `.env.local`. Nunca suba `.env.local` ni secretos a Git.

## Estructura
- `src/app/`: rutas y estilos globales mínimos (Next.js App Router).
- `docs/`: PRD, documentos del cliente, diseño y especificaciones (`docs/specs/`).

Las demás carpetas (`src/domain`, `src/server`, `db`, `tests`) se crean en las specs que las necesiten. Alias de importación: `@/*` → `src/*`.
