begin;

create table public.asas_captacao_projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 3 and 120),
  target_brl numeric(14,2) not null check (target_brl between 0 and 999999999999.99),
  source text not null check (char_length(trim(source)) between 3 and 300),
  updated_at timestamptz not null default now()
);

comment on table public.asas_captacao_projects is
  'Metas indicativas de projetos em planejamento. Não representa contas a receber.';
alter table public.asas_captacao_projects enable row level security;
revoke all on public.asas_captacao_projects from public, anon, authenticated;
grant select on public.asas_captacao_projects to authenticated;
grant insert (name, target_brl, source) on public.asas_captacao_projects to authenticated;

create policy captacao_read on public.asas_captacao_projects for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and (select public.asas_has_role(array['admin','projetos','financeiro','auditoria'])));
create policy captacao_insert on public.asas_captacao_projects for insert to authenticated
  with check ((select auth.jwt()->>'aal') = 'aal2'
    and (select public.asas_has_role(array['admin','projetos'])));
create unique index asas_captacao_project_name_unique
  on public.asas_captacao_projects (lower(trim(name)));

create table public.asas_captacao_audit (
  id bigint generated always as identity primary key,
  actor uuid,
  project_id uuid not null references public.asas_captacao_projects (id),
  event text not null check (event = 'project_created'),
  occurred_at timestamptz not null default now()
);
alter table public.asas_captacao_audit enable row level security;
revoke all on public.asas_captacao_audit from public, anon, authenticated;
grant select on public.asas_captacao_audit to authenticated;
create policy captacao_audit_read on public.asas_captacao_audit for select to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2'
    and (select public.asas_has_role(array['admin','auditoria'])));

create function public.asas_captacao_log_insert() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.asas_captacao_audit (actor, project_id, event)
    values (auth.uid(), new.id, 'project_created');
  return new;
end;
$$;
revoke all on function public.asas_captacao_log_insert() from public, anon, authenticated;
create trigger captacao_log_insert after insert on public.asas_captacao_projects
for each row execute function public.asas_captacao_log_insert();

insert into public.asas_captacao_projects (name, target_brl, source)
select name, target, 'Plano inicial da Central de Captação • 09/12/2026'
from (values ('ASAS do Esporte',250000), ('ASAS da Educação',350000),
  ('ASAS Digital',150000), ('ASAS da Cultura',180000), ('ASAS do Futuro',200000),
  ('ASAS Solidária',250000), ('ASAS Infraestrutura',500000)) as seed(name,target);

commit;
