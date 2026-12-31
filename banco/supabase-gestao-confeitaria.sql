-- Gestão Confeitaria (B&K e futuras) — rodar UMA vez no SQL Editor
-- do projeto Supabase "Cardápios online".
create table if not exists public.gestao_confeitaria (
  loja_slug text primary key,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
alter table public.gestao_confeitaria enable row level security;
-- Só quem está logado lê e grava. Visitante sem login: nada.
drop policy if exists "logado le" on public.gestao_confeitaria;
create policy "logado le" on public.gestao_confeitaria
  for select to authenticated using (true);
drop policy if exists "logado grava" on public.gestao_confeitaria;
create policy "logado grava" on public.gestao_confeitaria
  for insert to authenticated with check (true);
drop policy if exists "logado atualiza" on public.gestao_confeitaria;
create policy "logado atualiza" on public.gestao_confeitaria
  for update to authenticated using (true) with check (true);
