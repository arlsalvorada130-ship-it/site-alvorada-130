-- =====================================================================
-- Fase 2: histórico do irmão e presença (28/12/2026).
-- Rodar uma vez no SQL Editor, depois do 07-ficha.sql. Não traz dados pessoais.
--
-- Tabelas (todas ligadas ao irmão):
--   cargos_exercidos    cargos em gestões passadas ou em outras lojas
--   condecoracoes       nome, data e observação
--   visitacoes          visitas do irmão a outras lojas
--   admissoes           entradas e saídas de lojas, com anexo (PDF ou imagem)
--   historico_maconico  iniciação, elevação, exaltação, quite placet, filiação…
--   licencas            licenças do quadro
--   sessoes + presencas sessões da Loja e quem esteve (a fase 3 importa dos balaústres)
--
-- Quem vê: o próprio irmão e quem tem "Membros: ver a ficha completa" (ou editar).
-- Quem lança:
--   o próprio irmão, se tiver "Meu cadastro: lançar o próprio histórico":
--     cargos exercidos, condecorações e visitações;
--   Secretário (ou quem tiver "Membros: editar"): tudo.
-- =====================================================================

insert into public.areas (codigo, nome, grupo, ordem, grau_minimo, cargos) values
  ('meu_historico', 'Meu cadastro: lançar o próprio histórico (cargos, condecorações, visitações)', 'Membros', 10, 'AM', '{}')
on conflict (codigo) do nothing;

create table public.cargos_exercidos (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  cargo text not null,
  inicio date,
  fim date,
  loja text,
  loja_numero text,
  observacao text,
  criado_em timestamptz not null default now()
);

create table public.condecoracoes (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  nome text not null,
  data date,
  observacao text,
  criado_em timestamptz not null default now()
);

create table public.visitacoes (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  data date not null,
  loja text not null,
  loja_numero text,
  oriente text,
  observacao text,
  criado_em timestamptz not null default now()
);

create table public.admissoes (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  data_admissao date,
  data_saida date,
  forma_admissao text,
  forma_saida text,
  loja text,
  loja_numero text,
  observacao text,
  anexo_path text,
  criado_em timestamptz not null default now()
);

create table public.historico_maconico (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  data_inicial date,
  data_final date,
  tipo text not null,
  organizacao text,
  observacao text,
  criado_em timestamptz not null default now()
);

create table public.licencas (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  inicio date not null,
  fim date,
  motivo text,
  criado_em timestamptz not null default now()
);

create table public.sessoes (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  grau text not null default 'AM' check (grau in ('AM', 'CM', 'MM')),
  tipo text not null default 'Ordinária',
  balaustre_numero text,
  observacao text,
  criado_em timestamptz not null default now()
);

create table public.presencas (
  sessao_id uuid not null references public.sessoes(id) on delete cascade,
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  status text not null check (status in ('presente', 'ausente', 'justificado')),
  primary key (sessao_id, irmao_id)
);

create index presencas_irmao on public.presencas (irmao_id);

-- Mesmas regras para as seis tabelas de histórico.
do $$
declare
  t text;
  do_proprio boolean;
begin
  foreach t in array array['cargos_exercidos', 'condecoracoes', 'visitacoes', 'admissoes', 'historico_maconico', 'licencas'] loop
    do_proprio := t in ('cargos_exercidos', 'condecoracoes', 'visitacoes');
    execute format('create index %I on public.%I (irmao_id)', t || '_irmao', t);
    execute format('create trigger registrar after insert or update or delete on public.%I
                      for each row execute function public.registrar()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated
                      using (irmao_id = meu_irmao_id() or pode(''membros_fichas'') or pode(''membros_editar''))',
                   t || '_ver', t);
    execute format('create policy %I on public.%I for all to authenticated using (%s) with check (%s)',
                   t || '_mudar', t,
                   case when do_proprio then '(irmao_id = meu_irmao_id() and pode(''meu_historico'')) or pode(''membros_editar'')'
                        else 'pode(''membros_editar'')' end,
                   case when do_proprio then '(irmao_id = meu_irmao_id() and pode(''meu_historico'')) or pode(''membros_editar'')'
                        else 'pode(''membros_editar'')' end);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end
$$;

-- Sessões: todos os irmãos veem as datas; presença, só a própria (ou quem vê fichas).
create trigger registrar after insert or update or delete on public.sessoes
  for each row execute function public.registrar();
alter table public.sessoes enable row level security;
alter table public.presencas enable row level security;
create policy sessoes_ver on public.sessoes for select to authenticated using (meu_irmao_id() is not null);
create policy sessoes_mudar on public.sessoes for all to authenticated
  using (pode('membros_editar') or pode('balaustre')) with check (pode('membros_editar') or pode('balaustre'));
create policy presencas_ver on public.presencas for select to authenticated
  using (irmao_id = meu_irmao_id() or pode('membros_fichas') or pode('membros_editar'));
create policy presencas_mudar on public.presencas for all to authenticated
  using (pode('membros_editar') or pode('balaustre')) with check (pode('membros_editar') or pode('balaustre'));
grant select, insert, update, delete on public.sessoes, public.presencas to authenticated, service_role;
revoke all on public.sessoes, public.presencas from anon;

-- ---------- Frequência ----------
-- Percentual = presenças ÷ sessões lançadas para o irmão (justificadas contam
-- como sessão, mas aparecem à parte). A regra fina vem na fase 4.
-- Quem vê fichas recebe todos; os demais, só a própria linha.

create or replace function public.frequencia_irmaos()
returns table (irmao_id uuid, sessoes bigint, presentes bigint, justificadas bigint, percentual numeric)
language sql stable security definer set search_path = public as $$
  select p.irmao_id,
         count(*),
         count(*) filter (where p.status = 'presente'),
         count(*) filter (where p.status = 'justificado'),
         round(100.0 * count(*) filter (where p.status = 'presente') / count(*), 0)
    from presencas p
   where p.irmao_id = meu_irmao_id() or pode('membros_fichas') or pode('membros_editar')
   group by p.irmao_id
$$;

revoke execute on function public.frequencia_irmaos() from anon, public;
grant execute on function public.frequencia_irmaos() to authenticated;

-- ---------- Anexos (Storage) ----------
-- Pasta privada "documentos"; cada anexo fica em <id do irmão>/<nome>.
-- Ver: o próprio irmão e quem vê fichas. Enviar e apagar: quem edita membros.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy documentos_ver on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (
    split_part(name, '/', 1) = meu_irmao_id()::text or pode('membros_fichas') or pode('membros_editar')));
create policy documentos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and pode('membros_editar'));
create policy documentos_trocar on storage.objects for update to authenticated
  using (bucket_id = 'documentos' and pode('membros_editar'))
  with check (bucket_id = 'documentos' and pode('membros_editar'));
create policy documentos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and pode('membros_editar'));
