-- Solo se carga en el contenedor desechable, con las migraciones 01–03.
begin;

-- Reproduce los permisos directos observados en la auditoría previa a la 04.
grant truncate on public.perfiles, public.tareas, public.tarea_pasos,
  public.tarea_responsables, public.tarea_bloqueos to authenticated;
grant insert, update, delete on public.tarea_bloqueos to authenticated;
-- Comprueba también que una concesión de columna no sobreviva a la de tabla.
grant insert (expira_en), update (expira_en) on public.tarea_bloqueos to authenticated;

do $$
begin
  if exists (
    select 1
    from (values ('public.perfiles'), ('public.tareas'), ('public.tarea_pasos'),
                 ('public.tarea_responsables'), ('public.tarea_bloqueos')) as tablas(nombre)
    cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE')) as permisos(accion)
    where not has_table_privilege('authenticated', nombre, accion)
       or has_table_privilege('anon', nombre, accion)
  ) then
    raise exception 'El fixture no reproduce los permisos de tabla auditados antes de la 04';
  end if;
end $$;

do $$
declare
  total integer;
begin
  insert into public.perfiles (auth_id, nombre, correo, rol)
    select usuarios.id, cuentas.nombre, cuentas.correo, cuentas.rol::public.rol_usuario
    from (values
      ('admin@interact2hack.test', 'Administrador de prueba', 'administrador'),
      ('admin2@interact2hack.test', 'Segundo administrador de prueba', 'administrador'),
      ('superadmin@interact2hack.test', 'Superadministrador de prueba', 'super_admin'),
      ('estudiante1@interact2hack.test', 'Estudiante Demo 1', 'estudiante'),
      ('estudiante2@interact2hack.test', 'Estudiante Demo 2', 'estudiante'),
      ('estudiante3@interact2hack.test', 'Estudiante ajeno de prueba', 'estudiante')
    ) as cuentas(correo, nombre, rol)
    join auth.users as usuarios on usuarios.email = cuentas.correo;
  get diagnostics total = row_count;
  if total <> 6 then
    raise exception 'Se esperaban las seis cuentas ficticias de Auth';
  end if;
end $$;

insert into public.tareas (id, descripcion, lugar, vence_en, creada_por, observaciones)
  select :'tarea_historica'::uuid, 'SPEC-08 histórica', 'Aula de pruebas',
    clock_timestamp() - interval '1 hour', id, 'Observación histórica de prueba'
  from public.perfiles where correo = 'admin@interact2hack.test';

insert into public.tarea_responsables (tarea_id, estudiante_id)
  select :'tarea_historica'::uuid, id from public.perfiles where correo = 'estudiante1@interact2hack.test';

insert into public.tarea_pasos (tarea_id, orden, texto)
  values (:'tarea_historica'::uuid, 1, 'Paso histórico'), (:'tarea_historica'::uuid, 2, 'Paso pendiente');

-- El trigger anterior registra autoría y actividad, pero todavía no iniciada_en.
update public.tarea_pasos
  set marcado_por = (select id from public.perfiles where correo = 'estudiante1@interact2hack.test')
  where tarea_id = :'tarea_historica'::uuid and orden = 1;

commit;
