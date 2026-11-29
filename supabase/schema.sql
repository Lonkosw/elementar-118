-- ELEMENTAR 118 · tabelas e regras de segurança do Supabase.
--
-- Como aplicar: Supabase → SQL Editor → New query → cole este arquivo inteiro → Run.
-- Pode rodar mais de uma vez (usa "if not exists" e recria as regras).
--
-- Antes do login funcionar também é preciso desligar a confirmação por e-mail:
--   Authentication → Sign In / Providers → Email → desligar "Confirm email".
-- (O jogador entra com usuário e senha; por trás o usuário vira "usuario@elementar118.app",
--  um e-mail que não existe de verdade, então ninguém consegue confirmá-lo.)

-- ===== 1. TABELA DE PARTIDAS =====
-- Uma linha por partida jogada com o jogador logado.
create table if not exists public.partidas (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id_local         text not null,                       -- id que a partida tinha no navegador
  jogador          text not null,                       -- nome digitado na partida
  dificuldade      text not null check (dificuldade in ('facil', 'normal', 'dificil')),
  venceu           boolean not null,
  acertos          int  not null check (acertos between 0 and 118),
  tempo_usado      int  not null check (tempo_usado >= 0),
  tempo_descontado int  not null default 0 check (tempo_descontado >= 0),
  jogada_em        timestamptz not null,
  elementos        int[] not null default '{}',         -- números atômicos acertados
  erros            jsonb not null default '[]'::jsonb,  -- [{texto, tipo, desconto, segundos}]
  criado_em        timestamptz not null default now(),
  unique (user_id, id_local)                            -- reenviar a mesma partida não duplica
);

create index if not exists partidas_usuario_data_idx
  on public.partidas (user_id, jogada_em desc);

-- ===== 1b. PERMISSÕES =====
-- Projetos novos do Supabase NÃO liberam tabelas criadas por SQL para a API automaticamente.
-- Sem estas linhas tudo responde "permission denied for table partidas".
-- Só o jogador logado (authenticated) pode ler e gravar; visitante (anon) não tem acesso.
-- Não há update nem delete: o histórico não pode ser editado nem apagado pelo app.
grant usage on schema public to anon, authenticated, service_role;
revoke all on public.partidas from anon, authenticated;
grant select, insert on public.partidas to authenticated;
grant all on public.partidas to service_role;

-- ===== 2. SEGURANÇA (RLS) =====
-- Cada jogador só enxerga e grava as PRÓPRIAS partidas.
-- Não há regra de update nem de delete: o histórico não pode ser editado nem apagado pelo app.
alter table public.partidas enable row level security;

drop policy if exists "ler as proprias partidas" on public.partidas;
create policy "ler as proprias partidas"
  on public.partidas for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "gravar as proprias partidas" on public.partidas;
create policy "gravar as proprias partidas"
  on public.partidas for insert
  to authenticated
  with check (auth.uid() = user_id);
