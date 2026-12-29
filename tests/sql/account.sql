-- Solo en PostgreSQL vacío y desechable desde la raíz del repositorio.
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
create function auth.uid() returns uuid language sql stable as $$ select current_setting('request.uid',true)::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('request.claims',true)::jsonb $$;
grant usage on schema auth to authenticated;
\i docs/supabase/esquema-inicial.sql
set role authenticated;
set request.uid='00000000-0000-0000-0000-000000000001';
set request.claims='{"app_metadata":{"provider":"keycloak","focus_suite_role":"usuario"}}';
insert into public.projects(name) values('A');
insert into public.tasks(project_id,title) select id,'privada' from public.projects;
set request.uid='00000000-0000-0000-0000-000000000002';
set request.claims='{"app_metadata":{"provider":"keycloak","focus_suite_role":"admin"}}';
do $$ begin
  assert not exists (select from public.projects);
  assert not exists (select from public.tasks);
  update public.projects set name='intruso';
  assert not found;
  insert into public.projects(name) values('B');
  assert (select count(*) from public.projects)=1;
end $$;
set request.claims='{"app_metadata":{"provider":"keycloak"},"user_metadata":{"focus_suite_role":"admin"}}';
do $$ begin
  assert not exists (select from public.projects);
  begin
    insert into public.projects(name) values('sin rol');
    raise exception 'escritura sin rol';
  exception when insufficient_privilege then null;
  end;
end $$;
set request.claims='{"app_metadata":{"provider":"email","focus_suite_role":"admin"}}';
do $$ begin assert not exists (select from public.projects); end $$;
set request.uid='00000000-0000-0000-0000-000000000001';
set request.claims='{"app_metadata":{"provider":"keycloak","focus_suite_role":"usuario"}}';
do $$ begin
  assert (select name from public.projects)='A';
  assert (select count(*) from public.tasks)=1;
  assert not has_table_privilege('anon','public.projects','select');
end $$;
\echo RLS OK
