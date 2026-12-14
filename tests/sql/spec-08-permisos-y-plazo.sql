-- Regresión SQL para PostgreSQL de pruebas con las cuatro migraciones aplicadas.
-- Ejecutar en el proyecto Docker desechable después de cargar el fixture.
begin;

do $$
begin
  if exists (
    select 1
    from (values ('anon'), ('authenticated')) as roles(rol)
    cross join (values ('public.perfiles'), ('public.tareas'), ('public.tarea_pasos'),
                       ('public.tarea_responsables'), ('public.tarea_bloqueos')) as tablas(nombre)
    where has_table_privilege(rol, nombre, 'TRUNCATE')
  ) then
    raise exception 'Quedó un permiso efectivo de TRUNCATE para un rol ordinario';
  end if;
  if exists (
    select 1 from (values ('anon'), ('authenticated')) as roles(rol)
    cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')) as permisos(accion)
    where has_table_privilege(rol, 'public.tarea_bloqueos', accion)
  ) or exists (
    select 1 from (values ('anon'), ('authenticated')) as roles(rol)
    cross join (values ('tarea_id'), ('perfil_id'), ('expira_en'), ('token')) as columnas(nombre)
    where has_column_privilege(rol, 'public.tarea_bloqueos', nombre, 'INSERT')
       or has_column_privilege(rol, 'public.tarea_bloqueos', nombre, 'UPDATE')
       or has_column_privilege(rol, 'public.tarea_bloqueos', nombre, 'SELECT')
          <> (rol = 'authenticated' and nombre <> 'token')
  ) then
    raise exception 'Los privilegios efectivos de tarea_bloqueos no coinciden con el contrato S-17';
  end if;
end $$;

do $$
declare
  limite constant timestamptz := '2026-12-11T18:00:00Z';
  anterior constant timestamptz := limite - interval '1 microsecond';
  posterior constant timestamptz := limite + interval '1 microsecond';
begin
  if has_column_privilege('authenticated', 'public.perfiles', 'auth_id', 'INSERT')
    or has_column_privilege('authenticated', 'public.perfiles', 'auth_id', 'UPDATE')
    or has_column_privilege('anon', 'public.perfiles', 'auth_id', 'UPDATE') then
    raise exception 'La API ordinaria puede vincular o reemplazar la identidad de Auth';
  end if;
  if not has_column_privilege('authenticated', 'public.perfiles', 'nombre', 'INSERT')
    or not has_column_privilege('authenticated', 'public.perfiles', 'disponible', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.perfiles', 'eliminado_en', 'UPDATE') then
    raise exception 'La gestión ordinaria de perfiles perdió permisos';
  end if;

  if has_function_privilege('anon', 'public.guardar_avance_estudiante(uuid,jsonb,jsonb)', 'EXECUTE')
    or has_function_privilege('anon', 'public.confirmar_tarea_estudiante(uuid,jsonb,jsonb)', 'EXECUTE')
    or has_function_privilege('anon', 'public.actualizar_tarea_admin(uuid,text,text,timestamptz,jsonb,uuid[],uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.gestionar_bloqueo_tarea(uuid,text,uuid)', 'EXECUTE')
    or has_column_privilege('authenticated', 'public.tarea_bloqueos', 'token', 'SELECT')
    or has_function_privilege('anon', 'public.crear_tarea_con_indicaciones(text,text,timestamptz,text[],uuid[],text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.spec08_bloquear_perfiles_admin(uuid[])', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.ejecutar_tarea_estudiante(uuid,jsonb,jsonb,boolean)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.spec08_validar_plazo(timestamptz,timestamptz,boolean,timestamptz)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.guardar_avance_estudiante(uuid,jsonb,jsonb)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.confirmar_tarea_estudiante(uuid,jsonb,jsonb)', 'EXECUTE') then
    raise exception 'Los permisos de ejecución no coinciden con el contrato de SPEC-08';
  end if;
  if has_column_privilege('authenticated', 'public.tareas', 'iniciada_en', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tareas', 'vence_en', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tareas', 'indicaciones_admin', 'INSERT')
    or has_column_privilege('authenticated', 'public.tarea_pasos', 'texto', 'UPDATE')
    or has_table_privilege('authenticated', 'public.tarea_pasos', 'DELETE')
    or has_table_privilege('authenticated', 'public.tarea_responsables', 'INSERT')
    or has_table_privilege('authenticated', 'public.tarea_responsables', 'DELETE')
    or not has_table_privilege('authenticated', 'public.tareas', 'DELETE')
    or has_column_privilege('authenticated', 'public.tareas', 'iniciada_en', 'INSERT')
    or has_column_privilege('authenticated', 'public.tareas', 'terminada_en', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tareas', 'terminada_por', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tareas', 'observaciones', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tarea_pasos', 'marcado_por', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tarea_pasos', 'marcado_en', 'UPDATE')
    or has_column_privilege('authenticated', 'public.tarea_pasos', 'marcado_por_nombre', 'UPDATE')
    or has_table_privilege('authenticated', 'public.tarea_pasos', 'TRUNCATE') then
    raise exception 'Hay una vía de escritura directa fuera de las operaciones de SPEC-08';
  end if;

  if exists (
    select 1 from pg_catalog.pg_proc
    where oid in (
      'public.guardar_avance_estudiante(uuid,jsonb,jsonb)'::regprocedure,
      'public.confirmar_tarea_estudiante(uuid,jsonb,jsonb)'::regprocedure,
      'public.actualizar_tarea_admin(uuid,text,text,timestamptz,jsonb,uuid[],uuid)'::regprocedure,
      'public.gestionar_bloqueo_tarea(uuid,text,uuid)'::regprocedure,
      'public.crear_tarea_con_indicaciones(text,text,timestamptz,text[],uuid[],text)'::regprocedure,
      'public.trg_spec08_bloquear_tarea_hija()'::regprocedure
    )
    and (not prosecdef or not coalesce(proconfig @> array['search_path=pg_catalog, pg_temp'], false))
  ) then
    raise exception 'Una función privilegiada de SPEC-08 carece de search_path protegido';
  end if;

  perform public.spec08_validar_plazo(limite, null, false, anterior);
  begin
    perform public.spec08_validar_plazo(limite, null, false, limite);
    raise exception 'El instante exacto del límite debe bloquear el inicio';
  exception when sqlstate 'P0803' then
    null;
  end;
  begin
    perform public.spec08_validar_plazo(limite, null, true, posterior);
    raise exception 'La actividad histórica sin inicio acreditado no autoriza continuar';
  exception when sqlstate 'P0807' then
    null;
  end;
  -- El inicio se acreditó con el plazo anterior. El límite se adelantó después.
  perform public.spec08_validar_plazo(anterior, limite, true, posterior);
  if not public.spec08_bloqueo_vigente(limite, anterior)
    or public.spec08_bloqueo_vigente(limite, limite)
    or public.spec08_bloqueo_vigente(limite, posterior) then
    raise exception 'El bloqueo debe caducar en el instante exacto del límite';
  end if;
end;
$$;

do $$
declare
  auth_admin uuid;
  auth_admin2 uuid;
  tarea uuid;
  token uuid;
  siguiente uuid;
  vencimiento_anterior timestamptz;
  vence_tarea timestamptz := clock_timestamp() + interval '1 day';
begin
  select id into strict auth_admin from auth.users where email = 'admin@interact2hack.test';
  select id into strict auth_admin2 from auth.users where email = 'admin2@interact2hack.test';
  perform set_config('request.jwt.claim.sub', auth_admin::text, true);
  tarea := public.crear_tarea('Prueba de bloqueo renovable', 'Aula', vence_tarea, array['Paso'], '{}');
  token := public.gestionar_bloqueo_tarea(tarea, 'adquirir');
  if token is null or public.gestionar_bloqueo_tarea(tarea, 'adquirir') is not null then
    raise exception 'Dos aperturas de una cuenta no pueden coexistir';
  end if;

  -- Acorta el tiempo restante sin dormir para comprobar la ampliación real.
  vencimiento_anterior := clock_timestamp() + interval '1 minute';
  update public.tarea_bloqueos set expira_en = vencimiento_anterior where tarea_id = tarea;
  if public.gestionar_bloqueo_tarea(tarea, 'renovar', token) is distinct from token then
    raise exception 'No se pudo renovar el bloqueo';
  end if;
  if (select expira_en from public.tarea_bloqueos where tarea_id = tarea) <= vencimiento_anterior then
    raise exception 'La renovación no amplió el bloqueo';
  end if;
  if public.actualizar_tarea_admin(tarea, 'Edición renovada', 'Aula', vence_tarea,
      '[{"texto":"Paso"}]', '{}', token) is distinct from tarea then
    raise exception 'El bloqueo renovado no permitió guardar';
  end if;
  token := public.gestionar_bloqueo_tarea(tarea, 'adquirir');

  update public.tarea_bloqueos set expira_en = clock_timestamp() where tarea_id = tarea;
  if public.gestionar_bloqueo_tarea(tarea, 'renovar', token) is not null then
    raise exception 'Un bloqueo caducado se renovó';
  end if;
  perform set_config('request.jwt.claim.sub', auth_admin2::text, true);
  siguiente := public.gestionar_bloqueo_tarea(tarea, 'adquirir');
  if siguiente is null or siguiente = token then
    raise exception 'El segundo administrador no obtuvo un token nuevo tras la caducidad';
  end if;
  if public.gestionar_bloqueo_tarea(tarea, 'renovar', token) is not null
    or public.gestionar_bloqueo_tarea(tarea, 'liberar', token) is not null then
    raise exception 'El token antiguo renovó o liberó el bloqueo nuevo';
  end if;
  begin
    perform public.actualizar_tarea_admin(tarea, 'Edición obsoleta', 'Aula', vence_tarea,
      '[{"texto":"Paso"}]', '{}', token);
    raise exception 'El token antiguo permitió guardar';
  exception when sqlstate 'P0818' then
    null;
  end;
  perform set_config('request.jwt.claim.sub', auth_admin::text, true);
  if public.gestionar_bloqueo_tarea(tarea, 'renovar', siguiente) is not null
    or public.gestionar_bloqueo_tarea(tarea, 'liberar', siguiente) is not null then
    raise exception 'El token vigente funcionó con otro perfil';
  end if;
  perform set_config('request.jwt.claim.sub', auth_admin2::text, true);
  if public.gestionar_bloqueo_tarea(tarea, 'liberar', siguiente) is distinct from siguiente then
    raise exception 'El editor vigente no pudo liberar su bloqueo';
  end if;
end;
$$;

rollback;
