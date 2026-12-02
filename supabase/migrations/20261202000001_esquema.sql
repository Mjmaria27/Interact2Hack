-- SPEC-04 · Esquema base. Reglas del PRD v0.4 entre paréntesis.
-- Aplicar en orden: 000001 (esquema), 000002 (funciones y triggers), 000003 (RLS).

create type public.rol_usuario as enum ('super_admin', 'administrador', 'estudiante');

-- Perfiles: una cuenta (R2: nombre y correo) ligada a auth.users.
-- La baja de un estudiante es lógica (eliminado_en): conserva la autoría histórica (R10, R46).
create table public.perfiles (
  id uuid primary key default gen_random_uuid(),
  auth_id uuid unique references auth.users (id) on delete set null,
  nombre text not null check (length(btrim(nombre)) > 0),
  correo text not null check (length(btrim(correo)) > 0),
  rol public.rol_usuario not null,
  disponible boolean not null default true, -- R11
  eliminado_en timestamptz,
  creado_en timestamptz not null default now()
);
create unique index perfiles_correo_activo_uk on public.perfiles (lower(correo)) where eliminado_en is null;

-- Tareas (R13). El estado NO se almacena: se calcula (SPEC-05, R35).
create table public.tareas (
  id uuid primary key default gen_random_uuid(),
  descripcion text not null check (length(btrim(descripcion)) > 0),
  lugar text not null check (length(btrim(lugar)) > 0), -- obligatorio (S-35)
  vence_en timestamptz not null,
  creada_por uuid not null references public.perfiles (id) on delete restrict,
  creada_en timestamptz not null default now(),
  observaciones text, -- R27
  tiene_actividad boolean not null default false, -- D1: nunca vuelve a false
  terminada_en timestamptz,
  terminada_por uuid references public.perfiles (id) on delete restrict,
  check ((terminada_en is null) = (terminada_por is null))
);

-- Responsables (R20): varios, sin responsable principal.
create table public.tarea_responsables (
  tarea_id uuid not null references public.tareas (id) on delete cascade,
  estudiante_id uuid not null references public.perfiles (id) on delete restrict,
  asignado_en timestamptz not null default now(),
  primary key (tarea_id, estudiante_id)
);
create index tarea_responsables_estudiante_idx on public.tarea_responsables (estudiante_id);

-- Pasos del checklist (R21, R24): cada paso guarda quién lo marcó y cuándo (S-20).
-- marcado_por_nombre es una copia para conservar la autoría legible (R46).
create table public.tarea_pasos (
  id uuid primary key default gen_random_uuid(),
  tarea_id uuid not null references public.tareas (id) on delete cascade,
  orden integer not null check (orden >= 1),
  texto text not null check (length(btrim(texto)) > 0),
  marcado_por uuid references public.perfiles (id) on delete restrict,
  marcado_por_nombre text,
  marcado_en timestamptz,
  unique (tarea_id, orden),
  check ((marcado_por is null) = (marcado_en is null) and (marcado_por is null) = (marcado_por_nombre is null))
);
create index tarea_pasos_tarea_idx on public.tarea_pasos (tarea_id);

-- Bloqueo de edición entre administradores (R18, mecanismo S-17). Duración: 5 minutos [propuesta técnica].
create table public.tarea_bloqueos (
  tarea_id uuid primary key references public.tareas (id) on delete cascade,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  expira_en timestamptz not null
);
