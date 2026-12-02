-- SPEC-04 · Funciones auxiliares y reglas de integridad en la base de datos.
-- Convención: las invariantes se aplican siempre; las comprobaciones de actor solo cuando hay
-- sesión de usuario (auth.uid() no nulo). service_role omite RLS pero no las invariantes.

-- ===== Funciones auxiliares (security definer, sin recursión de RLS) =====
create function public.perfil_actual_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.perfiles where auth_id = auth.uid() and eliminado_en is null
$$;

create function public.rol_actual() returns public.rol_usuario
language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where auth_id = auth.uid() and eliminado_en is null
$$;

create function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.rol_actual() in ('super_admin', 'administrador'), false)
$$;

create function public.es_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.rol_actual() = 'super_admin', false)
$$;

create function public.es_responsable(p_tarea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.tarea_responsables
    where tarea_id = p_tarea and estudiante_id = public.perfil_actual_id()
  )
$$;

-- ===== Perfiles: último super admin (R44) y baja de estudiantes (R45) =====
create function public.trg_perfiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare otros integer;
begin
  if old.rol = 'super_admin' and old.eliminado_en is null
     and (tg_op = 'DELETE' or new.rol <> 'super_admin' or new.eliminado_en is not null) then
    -- Serializa operaciones concurrentes sobre super admins.
    perform pg_advisory_xact_lock(hashtext('perfiles_super_admin'));
    select count(*) into otros from public.perfiles
      where rol = 'super_admin' and eliminado_en is null and id <> old.id;
    if otros = 0 then
      raise exception 'No se puede eliminar ni degradar al último super admin (R44)';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger perfiles_guard before update or delete on public.perfiles
  for each row execute function public.trg_perfiles_guard();

-- Al dar de baja a un estudiante: sus tareas no terminadas quedan sin él como responsable y
-- reasignables; pasos marcados y tareas terminadas conservan su autoría (R10, R45, R46).
create function public.trg_perfiles_baja() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.eliminado_en is null and new.eliminado_en is not null then
    delete from public.tarea_responsables r using public.tareas t
      where r.estudiante_id = new.id and t.id = r.tarea_id and t.terminada_en is null;
    delete from public.tarea_bloqueos where perfil_id = new.id;
  end if;
  return new;
end $$;
create trigger perfiles_baja after update on public.perfiles
  for each row execute function public.trg_perfiles_baja();

-- ===== Bloqueo de edición (R18, S-17) =====
create function public.adquirir_bloqueo_tarea(p_tarea uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare yo uuid := public.perfil_actual_id();
begin
  if not public.es_admin() then raise exception 'Solo un administrador puede editar tareas'; end if;
  if exists (select 1 from public.tareas where id = p_tarea and terminada_en is not null) then
    raise exception 'Una tarea terminada no se puede editar (R29)';
  end if;
  insert into public.tarea_bloqueos (tarea_id, perfil_id, expira_en)
    values (p_tarea, yo, now() + interval '5 minutes')
  on conflict (tarea_id) do update
    set perfil_id = excluded.perfil_id, expira_en = excluded.expira_en
    where public.tarea_bloqueos.perfil_id = excluded.perfil_id or public.tarea_bloqueos.expira_en <= now();
  return exists (select 1 from public.tarea_bloqueos
                 where tarea_id = p_tarea and perfil_id = yo and expira_en > now());
end $$;

create function public.liberar_bloqueo_tarea(p_tarea uuid) returns void
language sql security definer set search_path = public as $$
  delete from public.tarea_bloqueos where tarea_id = p_tarea and perfil_id = public.perfil_actual_id()
$$;

create function public.tengo_bloqueo_tarea(p_tarea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tarea_bloqueos
                 where tarea_id = p_tarea and perfil_id = public.perfil_actual_id() and expira_en > now())
$$;

-- ===== Tareas =====
create function public.trg_tareas_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  rol public.rol_usuario := public.rol_actual();
  sin_marcar integer;
  total integer;
begin
  -- Una tarea terminada no se edita (R19, R29).
  if old.terminada_en is not null then
    raise exception 'Una tarea terminada no se puede editar (R29)';
  end if;
  if new.id <> old.id or new.creada_por <> old.creada_por or new.creada_en <> old.creada_en then
    raise exception 'id, creada_por y creada_en no se pueden modificar';
  end if;
  -- Actividad registrada (D1): solo la fija el trigger de pasos y nunca vuelve a false.
  if new.tiene_actividad is distinct from old.tiene_actividad then
    if pg_trigger_depth() < 2 then
      raise exception 'tiene_actividad no se modifica directamente (D1)';
    end if;
    if old.tiene_actividad and not new.tiene_actividad then
      raise exception 'La actividad registrada no se puede revertir (D1)';
    end if;
    return new; -- actualización interna: solo cambia tiene_actividad
  end if;

  -- Confirmación (R23, R25, R26, R47).
  if new.terminada_en is not null then
    if uid is not null and (rol is distinct from 'estudiante' or not public.es_responsable(old.id)) then
      raise exception 'Solo un responsable estudiante puede confirmar la tarea (R25, R47)';
    end if;
    select count(*), count(*) filter (where marcado_por is null) into total, sin_marcar
      from public.tarea_pasos where tarea_id = old.id;
    if total = 0 or sin_marcar > 0 then
      raise exception 'No se puede confirmar con pasos sin marcar (R23, R25)';
    end if;
    new.terminada_en := now();
    if uid is not null then new.terminada_por := public.perfil_actual_id(); end if;
  end if;

  if uid is not null then
    if rol = 'estudiante' then
      if new.descripcion <> old.descripcion or new.lugar <> old.lugar or new.vence_en <> old.vence_en then
        raise exception 'El estudiante no puede editar los datos de la tarea';
      end if;
    else
      -- Administradores: no confirman ni escriben observaciones (R47, R28b).
      if new.terminada_en is not null or new.terminada_por is not null
         or new.observaciones is distinct from old.observaciones then
        raise exception 'Un administrador no confirma tareas ni escribe observaciones (R47)';
      end if;
      -- Edición de datos: exige el bloqueo vigente (R18).
      if (new.descripcion <> old.descripcion or new.lugar <> old.lugar or new.vence_en <> old.vence_en)
         and not public.tengo_bloqueo_tarea(old.id) then
        raise exception 'Otro administrador está editando esta tarea o no adquirió el bloqueo (R18)';
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger tareas_update before update on public.tareas
  for each row execute function public.trg_tareas_update();

-- Eliminación de tareas (R17, R19): siempre, también para service_role.
create function public.trg_tareas_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.terminada_en is not null then
    raise exception 'Una tarea terminada no se puede eliminar (R19)';
  end if;
  if exists (select 1 from public.tarea_responsables where tarea_id = old.id) then
    raise exception 'No se puede eliminar una tarea con responsables (R17)';
  end if;
  if old.tiene_actividad then
    raise exception 'No se puede eliminar una tarea con actividad registrada (R17, D1)';
  end if;
  return old;
end $$;
create trigger tareas_delete before delete on public.tareas
  for each row execute function public.trg_tareas_delete();

-- Checklist mínimo de un paso (S-34): comprobado al final de la transacción.
create function public.trg_tareas_con_pasos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.tarea_pasos where tarea_id = new.id) then
    raise exception 'Una tarea debe tener al menos un paso en su checklist (S-34)';
  end if;
  return null;
end $$;
create constraint trigger tareas_con_pasos after insert on public.tareas
  deferrable initially deferred for each row execute function public.trg_tareas_con_pasos();

-- ===== Responsables (R20, R22) =====
create function public.trg_responsables_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare t public.tareas%rowtype;
begin
  select * into t from public.tareas where id = coalesce(new.tarea_id, old.tarea_id);
  if found and t.terminada_en is not null then
    raise exception 'No se cambian los responsables de una tarea terminada (R22)';
  end if;
  if tg_op = 'INSERT' and not exists (
    select 1 from public.perfiles where id = new.estudiante_id and rol = 'estudiante' and eliminado_en is null
  ) then
    raise exception 'El responsable debe ser un estudiante activo (R20)';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger responsables_guard before insert or delete on public.tarea_responsables
  for each row execute function public.trg_responsables_guard();

-- ===== Pasos del checklist (R23, R24, R29, R42, R43, R46, R47) =====
create function public.trg_pasos_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  rol public.rol_usuario := public.rol_actual();
  yo uuid := public.perfil_actual_id();
  t public.tareas%rowtype;
  tid uuid := coalesce(new.tarea_id, old.tarea_id);
begin
  select * into t from public.tareas where id = tid;
  if found and t.terminada_en is not null then
    raise exception 'Una tarea terminada no se puede editar (R29)';
  end if;

  if tg_op = 'DELETE' then
    if old.marcado_por is not null then
      raise exception 'No se elimina un paso marcado: se conserva el historial (R46)';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if new.marcado_por is not null then
      raise exception 'Un paso nuevo no puede nacer marcado';
    end if;
    return new;
  end if;

  -- UPDATE
  if new.tarea_id <> old.tarea_id then raise exception 'Un paso no cambia de tarea'; end if;

  if new.texto <> old.texto or new.orden <> old.orden then
    if old.marcado_por is not null then
      raise exception 'No se modifica un paso ya marcado (R46)';
    end if;
    if uid is not null and not public.es_admin() then
      raise exception 'Solo un administrador edita los pasos';
    end if;
  end if;

  if new.marcado_por is distinct from old.marcado_por
     or new.marcado_en is distinct from old.marcado_en
     or new.marcado_por_nombre is distinct from old.marcado_por_nombre then
    if uid is not null then
      if rol is distinct from 'estudiante' then
        raise exception 'Solo un estudiante marca pasos (R47)';
      end if;
      if not public.es_responsable(tid) then
        raise exception 'Solo un responsable actual puede marcar pasos (R43)';
      end if;
    end if;
    if old.marcado_por is null and new.marcado_por is not null then
      -- Marcar: queda como autor quien lo hace; la hora la fija el servidor.
      if uid is not null then new.marcado_por := yo; end if;
      new.marcado_en := now();
      new.marcado_por_nombre := (select nombre from public.perfiles where id = new.marcado_por);
    elsif old.marcado_por is not null and new.marcado_por is null then
      -- Desmarcar: solo el propio autor (R46).
      if uid is not null and old.marcado_por <> yo then
        raise exception 'Cada estudiante solo desmarca sus propios pasos (R46)';
      end if;
      new.marcado_en := null;
      new.marcado_por_nombre := null;
    elsif old.marcado_por is not null and new.marcado_por is not null then
      raise exception 'No se reasigna la autoría de un paso marcado (R46)';
    end if;
  end if;
  return new;
end $$;
create trigger pasos_guard before insert or update or delete on public.tarea_pasos
  for each row execute function public.trg_pasos_guard();

-- Primera marca guardada → actividad registrada (D1, R17).
create function public.trg_pasos_actividad() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.marcado_por is null and new.marcado_por is not null then
    update public.tareas set tiene_actividad = true where id = new.tarea_id and not tiene_actividad;
  end if;
  return null;
end $$;
create trigger pasos_actividad after update on public.tarea_pasos
  for each row execute function public.trg_pasos_actividad();

-- ===== Creación atómica de tareas (R13, R14, S-23, S-34) =====
-- Necesaria porque la API REST inserta en transacciones separadas y el checklist mínimo se
-- comprueba al final de la transacción. security invoker: aplica RLS y los triggers del usuario.
create function public.crear_tarea(
  p_descripcion text, p_lugar text, p_vence_en timestamptz,
  p_pasos text[], p_responsables uuid[] default '{}'
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare nueva uuid;
begin
  if coalesce(array_length(p_pasos, 1), 0) = 0 then
    raise exception 'Una tarea debe tener al menos un paso en su checklist (S-34)';
  end if;
  insert into public.tareas (descripcion, lugar, vence_en, creada_por)
    values (p_descripcion, p_lugar, p_vence_en, public.perfil_actual_id())
    returning id into nueva;
  insert into public.tarea_pasos (tarea_id, orden, texto)
    select nueva, n, p_pasos[n] from generate_subscripts(p_pasos, 1) as n;
  insert into public.tarea_responsables (tarea_id, estudiante_id)
    select nueva, unnest(p_responsables);
  return nueva;
end $$;
