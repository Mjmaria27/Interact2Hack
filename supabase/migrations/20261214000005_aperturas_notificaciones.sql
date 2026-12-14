begin;

-- El inicio de SPEC-08 sigue siendo único por tarea. Los inicios anteriores no se atribuyen retroactivamente.
alter table public.tareas add column iniciada_por uuid references public.perfiles(id) on delete restrict;
comment on column public.tareas.iniciada_en is
  'Primer inicio válido del equipo: apertura explícita o primera marca persistida (clientes anteriores).';
create function public.autor_inicio_tarea() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if old.iniciada_en is null and new.iniciada_en is not null then
    new.iniciada_por := public.perfil_actual_id();
  elsif new.iniciada_por is distinct from old.iniciada_por then
    raise exception 'No se puede modificar la autoría del inicio';
  end if;
  return new;
end $$;
revoke all on function public.autor_inicio_tarea() from public, anon, authenticated;
create trigger autor_inicio before update of iniciada_en, iniciada_por on public.tareas
  for each row execute function public.autor_inicio_tarea();

-- Una notificación por asignación vigente. Al retirar el acceso no queda una copia del título.
create table public.avisos_asignacion (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null,
  tarea_id uuid not null references public.tareas(id) on delete cascade,
  creado_en timestamptz not null default clock_timestamp(),
  leido_en timestamptz,
  unique (estudiante_id, tarea_id),
  foreign key (tarea_id, estudiante_id) references public.tarea_responsables(tarea_id, estudiante_id) on delete cascade
);
alter table public.avisos_asignacion enable row level security;
revoke all on public.avisos_asignacion from public, anon, authenticated;
grant select on public.avisos_asignacion to authenticated;
create policy avisos_propios on public.avisos_asignacion for select to authenticated
  using (estudiante_id = (select public.perfil_actual_id()) and (select public.rol_actual()) = 'estudiante');

create function public.notificar_asignacion() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  insert into public.avisos_asignacion(estudiante_id, tarea_id)
    values (new.estudiante_id, new.tarea_id) on conflict (estudiante_id, tarea_id) do nothing;
  return new;
end $$;
revoke all on function public.notificar_asignacion() from public, anon, authenticated;
create trigger aviso_nuevo after insert on public.tarea_responsables
  for each row execute function public.notificar_asignacion();

create function public.leer_aviso(p_aviso uuid) returns boolean
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  update public.avisos_asignacion set leido_en = coalesce(leido_en,clock_timestamp())
    where id = p_aviso and estudiante_id = public.perfil_actual_id() and public.rol_actual() = 'estudiante';
  return found;
end $$;

create function public.abrir_tarea_estudiante(p_tarea uuid) returns timestamptz
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid;
  tarea public.tareas%rowtype;
  instante timestamptz;
begin
  -- Mismo orden de bloqueo que SPEC-08. Volver a comprobar después de esperar por una reasignación.
  select id into actor from public.perfiles
    where auth_id = auth.uid() and rol = 'estudiante' and eliminado_en is null for share;
  if actor is null or not public.es_responsable(p_tarea) then
    raise sqlstate 'P0801' using message = 'sin_asignacion';
  end if;
  select * into tarea from public.tareas where id = p_tarea for update;
  if not found or not public.es_responsable(p_tarea) then
    raise sqlstate 'P0801' using message = 'sin_asignacion';
  end if;
  instante := clock_timestamp();
  if tarea.terminada_en is null and tarea.iniciada_en is null
     and not tarea.tiene_actividad and instante < tarea.vence_en then
    update public.tareas set iniciada_en = instante where id = p_tarea
      returning iniciada_en into tarea.iniciada_en;
  end if;
  update public.avisos_asignacion set leido_en = instante
    where tarea_id = p_tarea and estudiante_id = actor and leido_en is null;
  return tarea.iniciada_en;
end $$;
revoke all on function public.abrir_tarea_estudiante(uuid), public.leer_aviso(uuid) from public, anon, authenticated;
grant execute on function public.abrir_tarea_estudiante(uuid), public.leer_aviso(uuid) to authenticated;
-- R17/R19: ampliar el trigger existente. El DELETE ya tiene el bloqueo de la tarea;
-- las escrituras de pasos, asignaciones y apertura se serializan sobre esa fila.
create or replace function public.trg_tareas_delete() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
begin
  if old.terminada_en is not null then
    raise exception 'Una tarea terminada no se puede eliminar (R19)';
  end if;
  if old.tiene_actividad or exists (
    select 1 from public.tarea_pasos where tarea_id = old.id
      and (marcado_en is not null or marcado_por is not null)
  ) then
    raise exception 'La tarea tiene actividad registrada (R17, D1)';
  end if;
  if old.iniciada_en is not null or old.iniciada_por is not null then
    raise exception 'Inicio registrado (R17)';
  end if;
  if old.observaciones is not null then
    raise exception 'Observaciones de ejecución (R17)';
  end if;
  if exists (select 1 from public.tarea_responsables where tarea_id = old.id) then
    raise exception 'No se puede eliminar una tarea con responsables (R17)';
  end if;
  if exists (select 1 from public.tarea_bloqueos where tarea_id = old.id and expira_en > clock_timestamp()) then
    raise exception 'Edición en curso (R18)';
  end if;
  return old;
end $$;

commit;
