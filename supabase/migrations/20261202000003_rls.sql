-- SPEC-04 · RLS y privilegios. Sin política = sin acceso (denegado por defecto).

alter table public.perfiles enable row level security;
alter table public.tareas enable row level security;
alter table public.tarea_responsables enable row level security;
alter table public.tarea_pasos enable row level security;
alter table public.tarea_bloqueos enable row level security;

-- Privilegios: anon no accede a nada; authenticated, según RLS.
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;
grant select, insert, update, delete on public.perfiles, public.tareas, public.tarea_responsables,
  public.tarea_pasos to authenticated;
grant select on public.tarea_bloqueos to authenticated;
grant execute on function public.perfil_actual_id(), public.rol_actual(), public.es_admin(),
  public.es_super_admin(), public.es_responsable(uuid), public.adquirir_bloqueo_tarea(uuid),
  public.liberar_bloqueo_tarea(uuid), public.tengo_bloqueo_tarea(uuid),
  public.crear_tarea(text, text, timestamptz, text[], uuid[]) to authenticated;

-- Perfiles: cada usuario ve el suyo; los administradores ven todos (R9).
-- R8: solo el super admin gestiona cuentas de administrador y super admin; el administrador, estudiantes.
create policy perfiles_select on public.perfiles for select to authenticated
  using (auth_id = auth.uid() or public.es_admin());
create policy perfiles_insert on public.perfiles for insert to authenticated
  with check (public.es_super_admin() or (public.es_admin() and rol = 'estudiante'));
create policy perfiles_update on public.perfiles for update to authenticated
  using (public.es_super_admin() or (public.es_admin() and rol = 'estudiante'))
  with check (public.es_super_admin() or (public.es_admin() and rol = 'estudiante'));
create policy perfiles_delete on public.perfiles for delete to authenticated
  using (public.es_super_admin() or (public.es_admin() and rol = 'estudiante'));

-- Tareas: administradores todas; el estudiante solo las suyas (R9, S-33).
create policy tareas_select on public.tareas for select to authenticated
  using (public.es_admin() or public.es_responsable(id));
create policy tareas_insert on public.tareas for insert to authenticated
  with check (public.es_admin() and creada_por = public.perfil_actual_id());
create policy tareas_update on public.tareas for update to authenticated
  using (public.es_admin() or public.es_responsable(id))
  with check (public.es_admin() or public.es_responsable(id));
create policy tareas_delete on public.tareas for delete to authenticated
  using (public.es_admin());

-- Responsables: lectura propia o de administrador; escritura solo administrador (R22).
create policy responsables_select on public.tarea_responsables for select to authenticated
  using (public.es_admin() or estudiante_id = public.perfil_actual_id());
create policy responsables_insert on public.tarea_responsables for insert to authenticated
  with check (public.es_admin());
create policy responsables_delete on public.tarea_responsables for delete to authenticated
  using (public.es_admin());

-- Pasos: lectura para administradores y responsables; la escritura la refinan los triggers.
create policy pasos_select on public.tarea_pasos for select to authenticated
  using (public.es_admin() or public.es_responsable(tarea_id));
create policy pasos_insert on public.tarea_pasos for insert to authenticated
  with check (public.es_admin());
create policy pasos_update on public.tarea_pasos for update to authenticated
  using (public.es_admin() or public.es_responsable(tarea_id))
  with check (public.es_admin() or public.es_responsable(tarea_id));
create policy pasos_delete on public.tarea_pasos for delete to authenticated
  using (public.es_admin());

-- Bloqueos: solo lectura para administradores; se gestionan con las funciones.
create policy bloqueos_select on public.tarea_bloqueos for select to authenticated
  using (public.es_admin());
