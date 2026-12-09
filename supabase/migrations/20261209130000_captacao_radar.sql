begin;
create table public.asas_radar_sources (
  url text primary key check (length(url) <= 500 and url ~ '^https://[^/?#[:space:]@]+([/?][^#[:space:]]*)?$'),
  name text not null check (length(trim(name)) between 1 and 120)
);
create table public.asas_radar_opportunities (
  url text primary key check (length(url) <= 500 and url ~ '^https://[^/?#[:space:]@]+([/?][^#[:space:]]*)?$'),
  name text not null check (length(trim(name)) between 1 and 160),
  source text not null references public.asas_radar_sources(url),
  area text not null check (area in ('Educação','Esporte','Cultura','Tecnologia','Assistência social','Infraestrutura','Outra')),
  deadline date not null
);
alter table public.asas_radar_sources enable row level security;
alter table public.asas_radar_opportunities enable row level security;
revoke all on public.asas_radar_sources, public.asas_radar_opportunities from public, anon, authenticated;
grant select, insert on public.asas_radar_sources, public.asas_radar_opportunities to authenticated;
create policy radar_read on public.asas_radar_sources for select to authenticated
using ((select auth.jwt()->>'aal') = 'aal2' and (select public.asas_has_role(array['admin','projetos','financeiro','auditoria'])));
create policy radar_read on public.asas_radar_opportunities for select to authenticated
using ((select auth.jwt()->>'aal') = 'aal2' and (select public.asas_has_role(array['admin','projetos','financeiro','auditoria'])));
create policy radar_write on public.asas_radar_sources for insert to authenticated
with check ((select auth.jwt()->>'aal') = 'aal2' and (select public.asas_has_role(array['admin','projetos'])));
create policy radar_write on public.asas_radar_opportunities for insert to authenticated
with check ((select auth.jwt()->>'aal') = 'aal2' and (select public.asas_has_role(array['admin','projetos'])));
commit;
