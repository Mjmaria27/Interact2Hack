-- SPEC-08. Preparada para revisión. No reconstruye fechas ni mueve observaciones históricas.
begin;

alter table public.tareas
  add column iniciada_en timestamptz,
  add column indicaciones_admin text;

comment on column public.tareas.iniciada_en is
  'Inicio acreditado por una primera marca guardada antes del plazo vigente en ese momento.';
comment on column public.tareas.indicaciones_admin is
  'Instrucciones del administrador, independientes de las observaciones de ejecución.';

-- RLS conserva la gestión de perfiles por rol. Los permisos de columna separan
-- esa gestión de la vinculación a Auth. La provisión privilegiada ya existente
-- y la acción referencial ON DELETE SET NULL conservan su ámbito.
revoke insert, update on public.perfiles from public, anon, authenticated;
grant insert (nombre, correo, rol, disponible, eliminado_en)
  on public.perfiles to authenticated;
grant update (nombre, correo, rol, disponible, eliminado_en)
  on public.perfiles to authenticated;
revoke truncate on public.perfiles, public.tareas, public.tarea_pasos,
  public.tarea_responsables, public.tarea_bloqueos from public, anon, authenticated;

-- Asegura también los auxiliares y triggers anteriores alcanzados por esta ruta.
-- Sus referencias a objetos de aplicación ya están calificadas por esquema.
alter function public.perfil_actual_id() set search_path = pg_catalog, pg_temp;
alter function public.rol_actual() set search_path = pg_catalog, pg_temp;
alter function public.es_admin() set search_path = pg_catalog, pg_temp;
alter function public.es_super_admin() set search_path = pg_catalog, pg_temp;
alter function public.es_responsable(uuid) set search_path = pg_catalog, pg_temp;
alter function public.trg_perfiles_guard() set search_path = pg_catalog, pg_temp;
alter function public.trg_perfiles_baja() set search_path = pg_catalog, pg_temp;
alter function public.adquirir_bloqueo_tarea(uuid) set search_path = pg_catalog, pg_temp;
alter function public.liberar_bloqueo_tarea(uuid) set search_path = pg_catalog, pg_temp;
alter function public.tengo_bloqueo_tarea(uuid) set search_path = pg_catalog, pg_temp;
alter function public.trg_tareas_update() set search_path = pg_catalog, pg_temp;
alter function public.trg_tareas_delete() set search_path = pg_catalog, pg_temp;
alter function public.trg_tareas_con_pasos() set search_path = pg_catalog, pg_temp;
alter function public.trg_responsables_guard() set search_path = pg_catalog, pg_temp;
alter function public.trg_pasos_guard() set search_path = pg_catalog, pg_temp;
alter function public.trg_pasos_actividad() set search_path = pg_catalog, pg_temp;
alter function public.crear_tarea(text, text, timestamptz, text[], uuid[])
  set search_path = pg_catalog, pg_temp;

-- Las escrituras de ejecución y gestión se concentran en sus operaciones.
alter policy tareas_update on public.tareas
  using (public.es_admin()) with check (public.es_admin());
alter policy pasos_update on public.tarea_pasos
  using (public.es_admin()) with check (public.es_admin());

create function public.trg_spec08_inicio_inmutable() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if old.iniciada_en is not null and new.iniciada_en is distinct from old.iniciada_en then
    raise exception 'El inicio acreditado de la tarea no se puede modificar';
  end if;
  return new;
end;
$$;
revoke all on function public.trg_spec08_inicio_inmutable() from public, anon, authenticated;
create trigger spec08_inicio_inmutable before update of iniciada_en on public.tareas
  for each row execute function public.trg_spec08_inicio_inmutable();

-- Las escrituras directas existentes en tablas hijas llegan al trigger con
-- posibles bloqueos sobre filas hijas. NOWAIT impide invertir el orden de espera
-- frente a la ejecución (que bloquea primero la tarea). La llamada en conflicto
-- falla sin escribir esa sentencia. El formulario completo de SPEC-06 sigue
-- necesitando una transacción propia antes de activar el flujo en producción.
create function public.trg_spec08_bloquear_tarea_hija() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  tarea_id_actual uuid;
  cierre timestamptz;
begin
  if tg_op = 'DELETE' then
    tarea_id_actual := old.tarea_id;
  else
    tarea_id_actual := new.tarea_id;
    if tg_op = 'UPDATE' and new.tarea_id is distinct from old.tarea_id then
      raise exception 'La fila no se puede mover a otra tarea';
    end if;
  end if;

  select terminada_en into cierre
    from public.tareas where id = tarea_id_actual for update nowait;
  if cierre is not null then
    raise exception 'Una tarea terminada no se puede editar (R29)';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.trg_spec08_bloquear_tarea_hija() from public, anon, authenticated;
-- El prefijo hace que el bloqueo preceda a los triggers existentes de validación.
create trigger a_spec08_bloquear_pasos before insert or update or delete on public.tarea_pasos
  for each row execute function public.trg_spec08_bloquear_tarea_hija();
create trigger a_spec08_bloquear_responsables before insert or update or delete on public.tarea_responsables
  for each row execute function public.trg_spec08_bloquear_tarea_hija();

-- Los triggers originales asignan now(), la hora de inicio de la transacción.
-- Registra la hora efectiva después de las validaciones, incluso si hubo espera.
create function public.trg_spec08_hora_escritura() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if tg_table_name = 'tarea_pasos' then
    new.marcado_en := clock_timestamp();
  else
    new.terminada_en := clock_timestamp();
  end if;
  return new;
end;
$$;
revoke all on function public.trg_spec08_hora_escritura() from public, anon, authenticated;
create trigger z_spec08_hora_marca before update on public.tarea_pasos
  for each row when (old.marcado_por is null and new.marcado_por is not null)
  execute function public.trg_spec08_hora_escritura();
create trigger z_spec08_hora_cierre before update on public.tareas
  for each row when (old.terminada_en is null and new.terminada_en is not null)
  execute function public.trg_spec08_hora_escritura();

-- Un inicio acreditado sigue vigente aunque luego se adelante el plazo.
create function public.spec08_validar_plazo(
  p_vence_en timestamptz, p_iniciada_en timestamptz, p_tiene_actividad boolean, p_instante timestamptz
) returns void
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if p_iniciada_en is null and p_instante >= p_vence_en then
    if p_tiene_actividad then
      raise sqlstate 'P0807' using message = 'inicio_no_verificable';
    end if;
    raise sqlstate 'P0803' using message = 'vencida_sin_inicio';
  end if;
end;
$$;
revoke all on function public.spec08_validar_plazo(timestamptz, timestamptz, boolean, timestamptz)
  from public, anon, authenticated;

create function public.ejecutar_tarea_estudiante(
  p_tarea uuid, p_pasos jsonb, p_observaciones jsonb, p_confirmar boolean
) returns jsonb
language plpgsql set search_path = pg_catalog, pg_temp as $$
declare
  estudiante uuid;
  tarea public.tareas%rowtype;
  paso public.tarea_pasos%rowtype;
  cambio jsonb;
  esperado jsonb;
  paso_id uuid;
  vistos uuid[] := array[]::uuid[];
  marcado boolean;
  marca_anterior timestamptz;
  hora_marca timestamptz;
  inicio_nuevo timestamptz;
  hora_escritura timestamptz;
  texto_observaciones text;
  pasos_guardados jsonb;
begin
  -- Comparte bloqueo con la baja de perfil, que luego retira asignaciones.
  select id into estudiante from public.perfiles
    where auth_id = auth.uid() and rol = 'estudiante' and eliminado_en is null
    for share;
  if estudiante is null then
    raise sqlstate 'P0801' using message = 'sin_asignacion';
  end if;

  -- El primer filtro evita bloquear tareas ajenas. La segunda lectura verifica
  -- la asignación vigente después de obtener el bloqueo de la tarea.
  if not public.es_responsable(p_tarea) then
    raise sqlstate 'P0801' using message = 'sin_asignacion';
  end if;
  -- No esperar con el perfil bloqueado si otra operación tiene la tarea.
  select * into tarea from public.tareas where id = p_tarea for update nowait;
  if not found or not public.es_responsable(p_tarea) then
    raise sqlstate 'P0801' using message = 'sin_asignacion';
  end if;
  if tarea.terminada_en is not null then
    raise sqlstate 'P0802' using message = 'terminada';
  end if;

  perform public.spec08_validar_plazo(
    tarea.vence_en, tarea.iniciada_en, tarea.tiene_actividad, clock_timestamp()
  );
  if jsonb_typeof(p_pasos) is distinct from 'array' then
    raise sqlstate 'P0804' using message = 'datos_invalidos';
  end if;

  texto_observaciones := tarea.observaciones;
  if p_observaciones is not null then
    if jsonb_typeof(p_observaciones) is distinct from 'object' then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;
    if not (p_observaciones ?& array['esperado', 'valor'])
      or (p_observaciones - array['esperado', 'valor']) <> '{}'::jsonb
      or jsonb_typeof(p_observaciones->'esperado') not in ('string', 'null')
      or jsonb_typeof(p_observaciones->'valor') not in ('string', 'null')
      or p_observaciones->'valor' = p_observaciones->'esperado' then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;
    texto_observaciones := p_observaciones->>'valor';
    if texto_observaciones is not null and texto_observaciones ~ '^[[:space:]]*$' then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;
    if tarea.observaciones is distinct from (p_observaciones->>'esperado') then
      raise sqlstate 'P0805' using message = 'conflicto';
    end if;
  end if;

  for cambio in select value from jsonb_array_elements(p_pasos) loop
    esperado := cambio->'esperado';
    if jsonb_typeof(cambio) is distinct from 'object'
      or jsonb_typeof(esperado) is distinct from 'object' then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;
    if not (cambio ?& array['pasoId', 'marcado', 'esperado'])
      or (cambio - array['pasoId', 'marcado', 'esperado']) <> '{}'::jsonb
      or jsonb_typeof(cambio->'pasoId') is distinct from 'string'
      or jsonb_typeof(cambio->'marcado') is distinct from 'boolean'
      or not (esperado ?& array['texto', 'orden', 'marcadoEn'])
      or (esperado - array['texto', 'orden', 'marcadoEn']) <> '{}'::jsonb
      or jsonb_typeof(esperado->'texto') is distinct from 'string'
      or jsonb_typeof(esperado->'orden') is distinct from 'number'
      or jsonb_typeof(esperado->'marcadoEn') not in ('string', 'null') then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;

    paso_id := (cambio->>'pasoId')::uuid;
    marcado := (cambio->>'marcado')::boolean;
    if esperado->>'marcadoEn' is not null
      and (esperado->>'marcadoEn' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$') then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;
    marca_anterior := (esperado->>'marcadoEn')::timestamptz;
    if paso_id = any(vistos) or marcado = (marca_anterior is not null)
      or (esperado->>'orden')::integer < 1 then
      raise sqlstate 'P0804' using message = 'datos_invalidos';
    end if;
    vistos := array_append(vistos, paso_id);

    select * into paso from public.tarea_pasos
      where id = paso_id and tarea_id = p_tarea;
    if not found
      or paso.texto is distinct from (esperado->>'texto')
      or paso.orden is distinct from (esperado->>'orden')::integer then
      raise sqlstate 'P0805' using message = 'conflicto';
    end if;

    -- Otro responsable ya alcanzó el estado solicitado. Conserva su marca.
    if marcado and paso.marcado_por is not null then continue; end if;

    if paso.marcado_en is distinct from marca_anterior
      or (not marcado and paso.marcado_por is distinct from estudiante) then
      raise sqlstate 'P0805' using message = 'conflicto';
    end if;

    update public.tarea_pasos
      set marcado_por = case when marcado then estudiante else null end
      where id = paso_id and tarea_id = p_tarea
      returning marcado_en into hora_marca;
    if not found then
      raise sqlstate 'P0805' using message = 'conflicto';
    end if;
    if marcado and tarea.iniciada_en is null and inicio_nuevo is null then
      -- La hora devuelta por la escritura es la evidencia, incluso si
      -- el plazo se cruzó mientras se procesaba la solicitud.
      perform public.spec08_validar_plazo(
        tarea.vence_en, tarea.iniciada_en, tarea.tiene_actividad, hora_marca
      );
      inicio_nuevo := hora_marca;
    end if;
  end loop;

  if p_confirmar and (
    not exists (select 1 from public.tarea_pasos where tarea_id = p_tarea)
    or exists (select 1 from public.tarea_pasos where tarea_id = p_tarea and marcado_por is null)
  ) then
    raise sqlstate 'P0806' using message = 'pasos_pendientes';
  end if;

  hora_escritura := clock_timestamp();
  -- Un envío que no registra inicio (p. ej. solo observaciones) también
  -- debe seguir dentro del plazo al guardar si aún no hay inicio válido.
  perform public.spec08_validar_plazo(
    tarea.vence_en, coalesce(tarea.iniciada_en, inicio_nuevo), tarea.tiene_actividad, hora_escritura
  );

  update public.tareas
    set observaciones = texto_observaciones,
        iniciada_en = coalesce(iniciada_en, inicio_nuevo),
        terminada_en = case when p_confirmar then hora_escritura end
    where id = p_tarea
    returning * into tarea;
  -- Los triggers resuelven autoría, actividad y autor/hora de cierre.

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'orden', orden, 'texto', texto, 'marcadoEn', marcado_en,
    'marcadoPor', marcado_por_nombre, 'marcaPropia', coalesce(marcado_por = estudiante, false)
  ) order by orden), '[]'::jsonb)
    into pasos_guardados from public.tarea_pasos where tarea_id = p_tarea;

  return jsonb_build_object(
    'estado', case when p_confirmar then 'confirmada' else 'guardada' end,
    'progreso', jsonb_build_object(
      'tareaId', tarea.id, 'pasos', pasos_guardados,
      'observaciones', tarea.observaciones, 'iniciadaEn', tarea.iniciada_en
    )
  ) || case when p_confirmar then jsonb_build_object('terminadaEn', tarea.terminada_en) else '{}'::jsonb end;
exception
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow
    or numeric_value_out_of_range then
    raise sqlstate 'P0804' using message = 'datos_invalidos';
end;
$$;
revoke all on function public.ejecutar_tarea_estudiante(uuid, jsonb, jsonb, boolean)
  from public, anon, authenticated;

create function public.guardar_avance_estudiante(p_tarea uuid, p_pasos jsonb, p_observaciones jsonb default null)
returns jsonb language sql security definer set search_path = pg_catalog, pg_temp as $$
  select public.ejecutar_tarea_estudiante(p_tarea, p_pasos, p_observaciones, false)
$$;

create function public.confirmar_tarea_estudiante(p_tarea uuid, p_pasos jsonb, p_observaciones jsonb default null)
returns jsonb language sql security definer set search_path = pg_catalog, pg_temp as $$
  select public.ejecutar_tarea_estudiante(p_tarea, p_pasos, p_observaciones, true)
$$;

revoke all on function public.guardar_avance_estudiante(uuid, jsonb, jsonb),
  public.confirmar_tarea_estudiante(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.guardar_avance_estudiante(uuid, jsonb, jsonb),
  public.confirmar_tarea_estudiante(uuid, jsonb, jsonb) to authenticated;

-- Comparte el orden de ejecución: perfiles, tarea, bloqueo R18 y filas hijas.
-- La baja de un perfil puede modificar varias tareas; las tomas de bloqueo que
-- se cruzan con esa operación no esperan y el llamador reintenta el envío entero.
create function public.spec08_bloquear_perfiles_admin(p_responsables uuid[]) returns uuid
language plpgsql set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid;
  perfil_id uuid;
  perfil public.perfiles%rowtype;
begin
  select id into actor from public.perfiles
    where auth_id = auth.uid() and eliminado_en is null
      and rol in ('administrador', 'super_admin');
  if actor is null then
    raise sqlstate '42501' using message = 'Solo un administrador puede gestionar tareas';
  end if;

  if array_position(p_responsables, null::uuid) is not null then
    raise exception 'El responsable debe ser un estudiante activo (R20)';
  end if;
  for perfil_id in
    select id from unnest(p_responsables) as ids(id) union select actor order by 1
  loop
    select * into perfil from public.perfiles where id = perfil_id for share nowait;
    if perfil_id = actor and (
      not found or perfil.auth_id is distinct from auth.uid() or perfil.eliminado_en is not null
      or perfil.rol not in ('administrador', 'super_admin')
    ) then
      raise sqlstate '42501' using message = 'Solo un administrador puede gestionar tareas';
    end if;
    if perfil_id = any(p_responsables) and (
      not found or perfil.eliminado_en is not null or perfil.rol <> 'estudiante'
    ) then
      raise exception 'El responsable debe ser un estudiante activo (R20)';
    end if;
  end loop;
  return actor;
end;
$$;
revoke all on function public.spec08_bloquear_perfiles_admin(uuid[]) from public, anon, authenticated;

alter table public.tarea_bloqueos add column token uuid;
-- El editor solo escribe mediante las RPC; RLS por sí sola no retira ACL.
revoke select, insert, update, delete on public.tarea_bloqueos from public, anon, authenticated;
grant select (tarea_id, perfil_id, expira_en) on public.tarea_bloqueos to authenticated;
drop function public.adquirir_bloqueo_tarea(uuid);
drop function public.liberar_bloqueo_tarea(uuid);

create function public.spec08_bloqueo_vigente(p_expira timestamptz, p_instante timestamptz)
returns boolean language sql immutable strict set search_path = pg_catalog, pg_temp as $$
  select p_expira > p_instante
$$;
revoke all on function public.spec08_bloqueo_vigente(timestamptz, timestamptz)
  from public, anon, authenticated;

create function public.gestionar_bloqueo_tarea(p_tarea uuid, p_operacion text, p_token uuid default null)
returns uuid language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid;
  cierre timestamptz;
  bloqueo public.tarea_bloqueos%rowtype;
  instante timestamptz;
  nuevo uuid;
begin
  actor := public.spec08_bloquear_perfiles_admin('{}');
  select terminada_en into cierre from public.tareas where id = p_tarea for update nowait;
  if not found or cierre is not null then return null; end if;

  select * into bloqueo from public.tarea_bloqueos where tarea_id = p_tarea for update nowait;
  instante := clock_timestamp();
  if p_operacion = 'adquirir' and p_token is null then
    -- Las filas legadas, sin token, se sustituyen al abrir el nuevo editor.
    if bloqueo.token is not null and public.spec08_bloqueo_vigente(bloqueo.expira_en, instante) then
      return null;
    end if;
    nuevo := gen_random_uuid();
    insert into public.tarea_bloqueos (tarea_id, perfil_id, expira_en, token)
      values (p_tarea, actor, instante + interval '5 minutes', nuevo)
    on conflict (tarea_id) do update set perfil_id = excluded.perfil_id,
      expira_en = excluded.expira_en, token = excluded.token;
    return nuevo;
  end if;

  if p_token is null or bloqueo.token is distinct from p_token or bloqueo.perfil_id is distinct from actor
    or not public.spec08_bloqueo_vigente(bloqueo.expira_en, instante) then
    return null;
  end if;
  if p_operacion = 'renovar' then
    update public.tarea_bloqueos set expira_en = instante + interval '5 minutes' where tarea_id = p_tarea;
  elsif p_operacion = 'liberar' then
    delete from public.tarea_bloqueos where tarea_id = p_tarea;
  else
    return null;
  end if;
  return p_token;
end;
$$;
revoke all on function public.gestionar_bloqueo_tarea(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.gestionar_bloqueo_tarea(uuid, text, uuid) to authenticated;

create function public.crear_tarea_con_indicaciones(
  p_descripcion text, p_lugar text, p_vence_en timestamptz, p_pasos text[],
  p_responsables uuid[] default '{}', p_indicaciones_admin text default null
) returns uuid
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid;
  nueva uuid;
begin
  actor := public.spec08_bloquear_perfiles_admin(p_responsables);
  if coalesce(cardinality(p_pasos), 0) = 0 then
    raise exception 'Una tarea debe tener al menos un paso (S-34)';
  end if;
  if p_vence_en is null or not isfinite(p_vence_en) then
    raise exception 'El vencimiento debe ser una fecha válida';
  end if;
  if char_length(p_indicaciones_admin) > 1000 then
    raise exception 'Las indicaciones admiten hasta 1000 caracteres';
  end if;

  insert into public.tareas (descripcion, lugar, vence_en, creada_por, indicaciones_admin)
    values (p_descripcion, p_lugar, p_vence_en, actor, nullif(btrim(p_indicaciones_admin), ''))
    returning id into nueva;
  insert into public.tarea_pasos (tarea_id, orden, texto)
    select nueva, posicion, texto from unnest(p_pasos) with ordinality as pasos(texto, posicion);
  insert into public.tarea_responsables (tarea_id, estudiante_id)
    select nueva, estudiante_id from unnest(p_responsables) as ids(estudiante_id);
  return nueva;
end;
$$;

-- Conserva la firma de SPEC-04 y de las integraciones existentes.
create or replace function public.crear_tarea(
  p_descripcion text, p_lugar text, p_vence_en timestamptz, p_pasos text[],
  p_responsables uuid[] default '{}'
) returns uuid
language sql security invoker set search_path = pg_catalog, pg_temp as $$
  select public.crear_tarea_con_indicaciones(p_descripcion, p_lugar, p_vence_en, p_pasos, p_responsables)
$$;

create function public.actualizar_tarea_admin(
  p_tarea uuid, p_descripcion text, p_lugar text, p_vence_en timestamptz,
  p_pasos jsonb, p_responsables uuid[], p_token uuid
) returns uuid
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  actor uuid;
  cierre timestamptz;
  bloqueo public.tarea_bloqueos%rowtype;
  ultimo_orden integer;
  ids_pasos uuid[];
begin
  actor := public.spec08_bloquear_perfiles_admin(p_responsables);
  select terminada_en into cierre from public.tareas where id = p_tarea for update nowait;
  if not found then
    raise sqlstate '42501' using message = 'No se encontró la tarea';
  end if;
  if cierre is not null then
    raise exception 'Una tarea terminada no se puede editar (R29)';
  end if;

  select * into bloqueo from public.tarea_bloqueos where tarea_id = p_tarea for update nowait;
  if not found or p_token is null or bloqueo.token is distinct from p_token or bloqueo.perfil_id <> actor
    or not public.spec08_bloqueo_vigente(bloqueo.expira_en, clock_timestamp()) then
    raise sqlstate 'P0818' using message = 'El bloqueo de edición está ocupado o caducó (R18)';
  end if;
  if p_vence_en is null or not isfinite(p_vence_en) then
    raise exception 'El vencimiento debe ser una fecha válida';
  end if;
  if jsonb_typeof(p_pasos) is distinct from 'array' then
    raise exception 'El checklist no es válido';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_pasos) as elementos(paso)
      where jsonb_typeof(paso) <> 'object'
        or jsonb_typeof(paso->'texto') is distinct from 'string'
        or btrim(paso->>'texto') = ''
        or (paso ? 'id' and jsonb_typeof(paso->'id') not in ('string', 'null'))
  ) then
    raise exception 'Los pasos deben incluir texto válido';
  end if;
  select coalesce(array_agg(id), '{}'::uuid[]) into ids_pasos
    from jsonb_to_recordset(p_pasos) as enviados(id uuid) where id is not null;
  if cardinality(ids_pasos) <> (
    select count(*) from public.tarea_pasos where tarea_id = p_tarea and id = any(ids_pasos)
  ) then
    raise exception 'Hay pasos repetidos o que ya no pertenecen a la tarea';
  end if;

  update public.tareas
    set descripcion = p_descripcion, lugar = p_lugar, vence_en = p_vence_en
    where id = p_tarea;

  select coalesce(max(orden), 0) into ultimo_orden from public.tarea_pasos where tarea_id = p_tarea;
  delete from public.tarea_pasos
    where tarea_id = p_tarea and marcado_por is null and not (id = any(ids_pasos));
  update public.tarea_pasos as existente set texto = enviados.texto
    from jsonb_to_recordset(p_pasos) as enviados(id uuid, texto text)
    where existente.tarea_id = p_tarea and existente.id = enviados.id and existente.marcado_por is null
      and existente.texto is distinct from enviados.texto;
  insert into public.tarea_pasos (tarea_id, orden, texto)
    select p_tarea, ultimo_orden + row_number() over (order by posicion), paso->>'texto'
      from jsonb_array_elements(p_pasos) with ordinality as enviados(paso, posicion)
      where paso->>'id' is null;
  -- Si un estudiante marcó un paso mientras el formulario estaba abierto,
  -- se conserva el paso completo, incluso si quedó fuera del envío administrativo.
  if not exists (select 1 from public.tarea_pasos where tarea_id = p_tarea) then
    raise exception 'Una tarea debe tener al menos un paso (S-34)';
  end if;

  delete from public.tarea_responsables
    where tarea_id = p_tarea and not (estudiante_id = any(coalesce(p_responsables, '{}')));
  insert into public.tarea_responsables (tarea_id, estudiante_id)
    select p_tarea, estudiante_id from unnest(p_responsables) as ids(estudiante_id)
    on conflict (tarea_id, estudiante_id) do nothing;

  delete from public.tarea_bloqueos where tarea_id = p_tarea and perfil_id = actor;
  return p_tarea;
end;
$$;

revoke all on function public.crear_tarea_con_indicaciones(text, text, timestamptz, text[], uuid[], text),
  public.actualizar_tarea_admin(uuid, text, text, timestamptz, jsonb, uuid[], uuid),
  public.crear_tarea(text, text, timestamptz, text[], uuid[]) from public, anon, authenticated;
grant execute on function public.crear_tarea_con_indicaciones(text, text, timestamptz, text[], uuid[], text),
  public.actualizar_tarea_admin(uuid, text, text, timestamptz, jsonb, uuid[], uuid),
  public.crear_tarea(text, text, timestamptz, text[], uuid[]) to authenticated;

-- No permitir que el cliente descomponga la edición en escrituras independientes.
-- DELETE en tareas conserva su ruta original y los triggers R17/R19.
revoke insert, update on public.tareas from public, anon, authenticated;
revoke insert, update, delete on public.tarea_pasos, public.tarea_responsables from public, anon, authenticated;

commit;
