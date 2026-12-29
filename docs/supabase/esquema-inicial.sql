-- FocusSuite A · Esquema inicial propuesto para una base Supabase nueva.
-- Ejecutar el archivo completo una sola vez en el SQL Editor de A.
-- Requiere auth.users, auth.uid() y auth.jwt(). No importa datos de IndexedDB.
-- Sin un rol verificado en app_metadata.focus_suite_role, la API deniega el acceso.
-- El script falla y revierte la transacción si los objetos ya existen.

begin;

create schema focus_internal;
revoke all on schema focus_internal from public, anon, authenticated;
grant usage on schema focus_internal to authenticated;

-- Punto único de adaptación al futuro mapeo de roles de Keycloak.
-- Solo el servidor de confianza puede asignar estos metadatos.
create function focus_internal.account_id() returns uuid
language sql stable security invoker set search_path = '' as $$
  select case
    when auth.jwt() -> 'app_metadata' ->> 'provider' = 'keycloak'
     and auth.jwt() -> 'app_metadata' ->> 'focus_suite_role' in ('usuario', 'admin')
    then auth.uid()
  end
$$;
revoke all on function focus_internal.account_id() from public, anon, authenticated;
grant execute on function focus_internal.account_id() to authenticated;

-- Los títulos del temporizador admiten 200 unidades UTF-16.
create function focus_internal.valid_title(value text) returns boolean
language sql immutable strict security invoker set search_path = '' as $$
  select value ~ '[^[:space:]]'
    and char_length(value) + char_length(regexp_replace(value collate "C", U&'[\0001-\FFFF]', '', 'g')) <= 200
$$;
revoke all on function focus_internal.valid_title(text) from public, anon, authenticated;
grant execute on function focus_internal.valid_title(text) to authenticated;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  name text not null check (name ~ '[^[:space:]]'),
  description text not null default '',
  color text not null default 'Violeta' check (color in ('Violeta','Azul','Verde','Naranja','Rosa','Grafito')),
  icon text not null default 'folder' check (icon in ('folder','book','briefcase','home','star','heart')),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index projects_owner_idx on public.projects(user_id, archived);

create table public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  name text not null check (name ~ '[^[:space:]]'),
  color text not null check (color in ('Violeta','Azul','Verde','Naranja','Rosa','Grafito'))
);
create index labels_owner_idx on public.labels(user_id);

-- Días ISO del 1 (lunes) al 7 (domingo). La generación de fechas pertenece a la app.
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  title text not null check (focus_internal.valid_title(title)),
  description text not null default '',
  priority text check (priority in ('Baja','Media','Alta')),
  frequency text not null check (frequency in ('daily','weekly','monthly')),
  weekdays integer[],
  month_day smallint,
  starts_on date not null,
  start_time time,
  end_time time,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (project_id, id),
  check (
    (frequency = 'daily' and weekdays is null and month_day is null) or
    (frequency = 'weekly' and month_day is null and weekdays is not null
      and array_ndims(weekdays) = 1 and cardinality(weekdays) between 1 and 7
      and weekdays <@ array[1,2,3,4,5,6,7]) or
    (frequency = 'monthly' and weekdays is null and month_day is not null and month_day between 1 and 31)
  ),
  check (end_time >= start_time),
  check (start_time < time '24:00' and extract(second from start_time) = 0),
  check (end_time < time '24:00' and extract(second from end_time) = 0)
);

-- La propiedad se deriva del proyecto. Cada ocurrencia es una tarea independiente.
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  title text not null check (focus_internal.valid_title(title)),
  description text not null default '',
  status text not null default 'Pendiente' check (status in ('Pendiente','En curso','Hecha')),
  priority text check (priority in ('Baja','Media','Alta')),
  start_date date,
  start_time time,
  end_date date,
  end_time time,
  selected_day date,
  completed_at timestamptz,
  archived boolean not null default false,
  routine_id uuid,
  occurrence_date date,
  omitted boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (project_id, routine_id) references public.routines(project_id, id) on delete restrict,
  unique (routine_id, occurrence_date),
  check ((routine_id is null) = (occurrence_date is null)),
  check (not omitted or (routine_id is not null and status <> 'Hecha')),
  check ((status = 'Hecha') = (completed_at is not null)),
  check (start_time is null or start_date is not null),
  check (end_time is null or end_date is not null),
  check (start_date <= end_date),
  check (start_date <> end_date or start_time <= end_time),
  check (start_time < time '24:00' and extract(second from start_time) = 0),
  check (end_time < time '24:00' and extract(second from end_time) = 0)
);
create index tasks_project_idx on public.tasks(project_id, archived, status);
create index tasks_due_idx on public.tasks(project_id, end_date) where not archived and not omitted;
create index tasks_start_idx on public.tasks(project_id, start_date) where not archived and not omitted;
create index tasks_day_idx on public.tasks(project_id, selected_day) where selected_day is not null;
create index tasks_completed_idx on public.tasks(project_id, completed_at) where completed_at is not null;

create table public.task_labels (
  task_id uuid not null references public.tasks(id) on delete restrict,
  label_id uuid not null references public.labels(id) on delete restrict,
  primary key (task_id, label_id)
);
create index task_labels_label_idx on public.task_labels(label_id);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete restrict,
  text text not null check (text ~ '[^[:space:]]'),
  done boolean not null default false,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);
create index checklist_task_idx on public.checklist_items(task_id, position, created_at);

-- Un recordatorio pertenece a una tarea concreta o a toda una rutina.
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks(id) on delete restrict,
  routine_id uuid references public.routines(id) on delete restrict,
  anchor text not null check (anchor in ('start','end')),
  minutes_before integer not null check (minutes_before >= 0),
  enabled boolean not null default true,
  check (num_nonnulls(task_id, routine_id) = 1)
);
create unique index reminders_task_idx on public.reminders(task_id, anchor, minutes_before)
  where task_id is not null;
create unique index reminders_routine_idx on public.reminders(routine_id, anchor, minutes_before)
  where routine_id is not null;

-- La clave impide entregar el mismo aviso dos veces para una misma ocurrencia.
create table public.notifications (
  task_id uuid not null references public.tasks(id) on delete restrict,
  reminder_id uuid not null references public.reminders(id) on delete restrict,
  scheduled_at timestamptz not null,
  delivered_at timestamptz not null default statement_timestamp(),
  read_at timestamptz,
  primary key (task_id, reminder_id),
  check (scheduled_at <= delivered_at),
  check (read_at >= delivered_at)
);
create index notifications_reminder_idx on public.notifications(reminder_id);

-- Bloquear las filas padre hasta terminar la escritura evita carreras con el archivo.
-- Las funciones son SECURITY INVOKER. Las consultas internas también respetan RLS.
create function focus_internal.guard_project() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (old.archived or new.archived) and
     (to_jsonb(new) - 'archived') is distinct from (to_jsonb(old) - 'archived') then
    raise exception 'Restaura el proyecto antes de editarlo' using errcode = '42501';
  end if;
  return new;
end
$$;
create trigger project_archive before update on public.projects
for each row execute function focus_internal.guard_project();

create function focus_internal.guard_work() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.title := regexp_replace(new.title, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  perform 1 from public.projects where id = new.project_id and not archived for share;
  if not found then
    raise exception 'Proyecto no disponible' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' then
    if (old.archived or new.archived) and
       (to_jsonb(new) - 'archived') is distinct from (to_jsonb(old) - 'archived') then
      raise exception 'Restaura el registro antes de editarlo' using errcode = '42501';
    end if;
  end if;
  if tg_table_name = 'tasks' then
    if tg_op = 'INSERT' and new.routine_id is not null then
      perform 1 from public.routines where id = new.routine_id
        and project_id = new.project_id and not archived for share;
      if not found then
        raise exception 'Rutina no disponible' using errcode = '42501';
      end if;
    end if;
    if new.status = 'Hecha' then
      new.completed_at := coalesce(new.completed_at, statement_timestamp());
    else
      new.completed_at := null;
    end if;
  end if;
  return new;
end
$$;
create trigger task_writes before insert or update on public.tasks
for each row execute function focus_internal.guard_work();
create trigger routine_writes before insert or update on public.routines
for each row execute function focus_internal.guard_work();

create function focus_internal.guard_detail() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  target uuid;
  series uuid;
begin
  if tg_op = 'DELETE' then target := old.task_id;
  else target := new.task_id;
  end if;
  if target is not null then
    select t.routine_id into series
      from public.tasks t join public.projects p on p.id = t.project_id
      where t.id = target and not p.archived and not t.archived
      for share of p,t;
  else
    perform 1 from public.routines r join public.projects p on p.id = r.project_id
      where r.id = new.routine_id and not p.archived and not r.archived
      for share of p,r;
  end if;
  if not found then
    raise exception 'Tarea o rutina no disponible' using errcode = '42501';
  end if;
  if tg_table_name = 'notifications' and tg_op = 'INSERT' then
    perform 1 from public.reminders r where r.id = new.reminder_id and r.enabled
      and (r.task_id = target or r.routine_id = series) for share;
    if not found then
      raise exception 'Recordatorio no disponible para esta tarea' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;
create trigger task_label_writes before insert or delete on public.task_labels
for each row execute function focus_internal.guard_detail();
create trigger checklist_writes before insert or update or delete on public.checklist_items
for each row execute function focus_internal.guard_detail();
create trigger reminder_writes before insert or update on public.reminders
for each row execute function focus_internal.guard_detail();
create trigger notification_writes before insert or update on public.notifications
for each row execute function focus_internal.guard_detail();

revoke all on function focus_internal.guard_project(), focus_internal.guard_work(),
  focus_internal.guard_detail() from public, anon, authenticated;

-- Privilegios mínimos, incluso en proyectos con permisos predeterminados amplios.
revoke all on public.projects, public.labels, public.routines, public.tasks, public.task_labels,
  public.checklist_items, public.reminders, public.notifications from public, anon, authenticated;

grant select on public.projects, public.labels, public.routines, public.tasks, public.task_labels,
  public.checklist_items, public.reminders, public.notifications to authenticated;
grant insert (name, description, color, icon), update (name, description, color, icon, archived)
  on public.projects to authenticated;
grant insert (name, color), update (name, color) on public.labels to authenticated;
grant insert (project_id, title, description, priority, frequency, weekdays, month_day, starts_on, start_time, end_time),
  update (title, description, priority, frequency, weekdays, month_day, starts_on, start_time, end_time, archived)
  on public.routines to authenticated;
grant insert (project_id, title, description, priority, start_date, start_time, end_date, end_time,
              selected_day, routine_id, occurrence_date),
  update (title, description, priority, start_date, start_time, end_date, end_time,
          selected_day, status, omitted, archived)
  on public.tasks to authenticated;
grant insert, delete on public.task_labels to authenticated;
grant insert (task_id, text, position, done), update (text, position, done), delete
  on public.checklist_items to authenticated;
grant insert (task_id, routine_id, anchor, minutes_before), update (enabled)
  on public.reminders to authenticated;
-- La futura operación de entrega debe calcular el instante previsto desde los
-- horarios y la zona local. El navegador solo puede consultar y marcar avisos.
grant update (read_at) on public.notifications to authenticated;

-- Cada relación se evalúa sobre las filas visibles de sus tablas padre.
-- FOR ALL solo se aplica a operaciones con GRANT. Ni admin ni usuario pueden
-- eliminar definitivamente proyectos o tareas, cambiar su dueño ni trasladarlas.
alter table public.projects enable row level security;
create policy projects_owner on public.projects
  for all to authenticated
  using (user_id = (select focus_internal.account_id()))
  with check (user_id = (select focus_internal.account_id()));

alter table public.labels enable row level security;
create policy labels_owner on public.labels
  for all to authenticated
  using (user_id = (select focus_internal.account_id()))
  with check (user_id = (select focus_internal.account_id()));

alter table public.routines enable row level security;
create policy routines_owner on public.routines
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id))
  with check (exists (select 1 from public.projects p where p.id = project_id));

alter table public.tasks enable row level security;
create policy tasks_owner on public.tasks
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id))
  with check (exists (select 1 from public.projects p where p.id = project_id));

alter table public.task_labels enable row level security;
create policy task_labels_owner on public.task_labels
  for all to authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id)
    and exists (select 1 from public.labels l where l.id = label_id))
  with check (exists (select 1 from public.tasks t where t.id = task_id)
    and exists (select 1 from public.labels l where l.id = label_id));

alter table public.checklist_items enable row level security;
create policy checklist_items_owner on public.checklist_items
  for all to authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id))
  with check (exists (select 1 from public.tasks t where t.id = task_id));

alter table public.reminders enable row level security;
create policy reminders_owner on public.reminders
  for all to authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id)
    or exists (select 1 from public.routines r where r.id = routine_id))
  with check (exists (select 1 from public.tasks t where t.id = task_id)
    or exists (select 1 from public.routines r where r.id = routine_id));

alter table public.notifications enable row level security;
create policy notifications_owner on public.notifications
  for all to authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id)
    and exists (select 1 from public.reminders r where r.id = reminder_id))
  with check (exists (select 1 from public.tasks t where t.id = task_id)
    and exists (select 1 from public.reminders r where r.id = reminder_id));

commit;
