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

-- ===== 3. CONQUISTAS =====
-- Uma linha por conquista desbloqueada pelo jogador logado (assim aparecem em qualquer navegador).
create table if not exists public.conquistas (
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  conquista_id    text not null,
  desbloqueada_em timestamptz not null default now(),
  primary key (user_id, conquista_id)
);

revoke all on public.conquistas from anon, authenticated;
grant select, insert on public.conquistas to authenticated;
grant all on public.conquistas to service_role;

alter table public.conquistas enable row level security;

drop policy if exists "ler as proprias conquistas" on public.conquistas;
create policy "ler as proprias conquistas"
  on public.conquistas for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "gravar as proprias conquistas" on public.conquistas;
create policy "gravar as proprias conquistas"
  on public.conquistas for insert to authenticated
  with check (auth.uid() = user_id);

-- ===== 4. RANKING PÚBLICO (visitantes também veem) =====
-- A view roda com as permissões do dono (ignora a RLS de "partidas") e expõe SÓ o necessário:
-- nome digitado, acertos, tempo e data, apenas o top 10 de cada dificuldade.
-- Não mostra user_id, elementos nem erros.
create or replace view public.ranking_publico as
select id_local, jogador, dificuldade, venceu, acertos, tempo_usado, jogada_em
from (
  select p.*,
         row_number() over (
           partition by dificuldade
           order by acertos desc, tempo_usado asc, jogada_em asc
         ) as posicao
  from public.partidas p
) t
where posicao <= 10;

revoke all on public.ranking_publico from anon, authenticated;
grant select on public.ranking_publico to anon, authenticated;
