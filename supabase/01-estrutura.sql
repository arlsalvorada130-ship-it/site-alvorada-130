-- =====================================================================
-- Site da A∴R∴L∴S∴ Alvorada nº 130: banco de dados (Supabase / Postgres)
-- Fase 1: irmãos, cargos por gestão, regras de acesso por grau e cargo.
--
-- Como usar: no Supabase, SQL Editor > New query, colar este arquivo
-- inteiro e clicar em Run. Rodar UMA vez, num projeto novo.
--
-- Este arquivo NÃO traz dados da Loja (nomes, CIM). O quadro fica em
-- outro arquivo, guardado só no repositório privado do App Balaústre.
--
-- A segurança está aqui, no servidor: as regras (RLS) valem para quem
-- usa o site e para quem tentar chamar o banco direto. A chave "anon"
-- que vai no site é pública por natureza; sem login, ela não abre nada.
-- =====================================================================

-- ---------- Graus ----------

create or replace function public.grau_ordem(g text)
returns int language sql immutable as $$
  select case g when 'AM' then 1 when 'CM' then 2 when 'MM' then 3 else 0 end
$$;

-- ---------- Tabelas ----------

create table public.irmaos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  cim text unique,
  nome text not null,
  grau text check (grau in ('AM', 'CM', 'MM')),
  mestre_instalado boolean not null default false,
  situacao text not null default 'ativo',
  email text unique,
  telefone text,
  data_iniciacao date,
  data_elevacao date,
  data_exaltacao date,
  data_filiacao date,
  data_instalacao date,
  admin boolean not null default false,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.situacoes (
  codigo text primary key,
  nome text not null,
  ordem int not null default 0,
  bloqueia_tudo boolean not null default false,
  areas_bloqueadas text[] not null default '{}'
);

alter table public.irmaos
  add constraint irmaos_situacao_fk foreign key (situacao) references public.situacoes(codigo)
  deferrable initially deferred;

create table public.cargos (
  codigo text primary key,
  nome text not null,
  ordem int not null default 0
);

create table public.gestoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  inicio date not null,
  fim date,
  check (fim is null or fim >= inicio)
);

create table public.cargos_irmao (
  id uuid primary key default gen_random_uuid(),
  gestao_id uuid not null references public.gestoes(id) on delete cascade,
  cargo text not null references public.cargos(codigo) on update cascade,
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  unique (gestao_id, cargo, irmao_id)
);

-- Cada área (ou ação) do site e quem pode abrir.
-- cargos vazio = qualquer cargo (basta o grau).
create table public.areas (
  codigo text primary key,
  nome text not null,
  grupo text not null default '',
  ordem int not null default 0,
  grau_minimo text not null default 'AM' check (grau_minimo in ('AM', 'CM', 'MM')),
  cargos text[] not null default '{}'
);

create table public.registro (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  quem uuid,
  quem_nome text,
  tabela text not null,
  acao text not null,
  antes jsonb,
  depois jsonb
);

-- ---------- Dados fixos (sem dados pessoais) ----------

insert into public.situacoes (codigo, nome, ordem, bloqueia_tudo, areas_bloqueadas) values
  ('ativo',        'Ativo',        1, false, '{}'),
  ('licenca',      'Licença',      2, false, '{}'),
  ('quite_placet', 'Quite placet', 3, true,  '{}'),
  ('irregular',    'Irregular',    4, true,  '{}');

-- A mesma lista do App Balaústre (listaCargos).
insert into public.cargos (codigo, nome, ordem) values
  ('vm',      'Ven∴M∴',            1),
  ('pv',      '1º Vig∴',           2),
  ('sv',      '2º Vig∴',           3),
  ('orad',    'Orad∴',             4),
  ('secr',    'Secr∴',             5),
  ('tes',     'Tes∴',              6),
  ('chanc',   'Chanc∴',            7),
  ('hosp',    'Hosp∴',             8),
  ('mcer',    'M∴ de CCer∴',       9),
  ('pdiac',   '1º Diác∴',         10),
  ('sdiac',   '2º Diác∴',         11),
  ('gtemplo', 'G∴ do T∴',         12),
  ('cobext',  'Cob∴ Ext∴',        13),
  ('mharm',   'M∴ de Harm∴',      14),
  ('mbanq',   'M∴ de Banq∴',      15),
  ('pestand', 'Porta-Estandarte', 16),
  ('pespada', 'Porta-Espada',     17),
  ('bibl',    'Bibliotecário',    18),
  ('pexp',    '1º Exp∴',          19),
  ('sexp',    '2º Exp∴',          20),
  ('vmhon',   'V∴M∴ Hon∴',        21),
  ('marq',    'M∴ Arq∴ do T∴',    22),
  ('exven',   'Ex-Ven∴',          23);

-- Regras iniciais (docs/site-alvorada.md). Mudam-se na página de Configurações.
insert into public.areas (codigo, nome, grupo, ordem, grau_minimo, cargos) values
  ('meu_cadastro',     'Meu cadastro: ver e corrigir o próprio',         'Membros',     10, 'AM', '{}'),
  ('membros_quadro',   'Membros: ver o quadro',                          'Membros',     11, 'AM', '{}'),
  ('membros_fichas',   'Membros: ver a ficha completa e a presença',     'Membros',     12, 'AM', '{secr,chanc,vm}'),
  ('membros_editar',   'Membros: editar qualquer cadastro',              'Membros',     13, 'AM', '{secr,vm}'),
  ('visitantes',       'Visitantes',                                     'Membros',     14, 'AM', '{secr,chanc,vm}'),
  ('balaustre',        'Balaústre: lavrar e gerar o Word',               'Secretaria',  20, 'AM', '{secr}'),
  ('arquivo_am',       'Arquivo de Balaústres de A∴M∴',                  'Secretaria',  21, 'AM', '{}'),
  ('arquivo_cm',       'Arquivo de Balaústres de C∴M∴',                  'Secretaria',  22, 'CM', '{}'),
  ('arquivo_mm',       'Arquivo de Balaústres de M∴M∴',                  'Secretaria',  23, 'MM', '{}'),
  ('agenda',           'Agenda',                                         'Loja',        30, 'AM', '{}'),
  ('documentos',       'Documentos',                                     'Loja',        31, 'AM', '{}'),
  ('avisos_ler',       'Avisos: ler',                                    'Loja',        32, 'AM', '{}'),
  ('avisos_publicar',  'Avisos: publicar',                               'Loja',        33, 'AM', '{vm,secr}'),
  ('configuracoes',    'Configurações',                                  'Administração', 90, 'AM', '{vm,secr}');

-- ---------- Funções de acesso ----------
-- "security definer": rodam com o dono das tabelas, para poderem ler o
-- quadro e as regras mesmo quando o irmão não pode ler essas tabelas.

create or replace function public.meu_irmao_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from irmaos where user_id = auth.uid()
$$;

create or replace function public.sou_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select admin from irmaos where user_id = auth.uid()), false)
$$;

-- Cargos do irmão logado nas gestões em vigor hoje.
create or replace function public.meus_cargos()
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct ci.cargo), '{}')
  from cargos_irmao ci
  join gestoes g on g.id = ci.gestao_id
  join irmaos i on i.id = ci.irmao_id
  where i.user_id = auth.uid()
    and g.inicio <= current_date
    and (g.fim is null or g.fim >= current_date)
$$;

-- A regra: grau mínimo E (se a área pede) um dos cargos, e a situação
-- não pode bloquear a área. Administradores entram em tudo.
create or replace function public.pode(p_area text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  i irmaos;
  a areas;
  s situacoes;
begin
  select * into i from irmaos where user_id = auth.uid();
  if not found then return false; end if;
  if i.admin then return true; end if;

  select * into a from areas where codigo = p_area;
  if not found then return false; end if;

  select * into s from situacoes where codigo = i.situacao;
  if found and (s.bloqueia_tudo or p_area = any (s.areas_bloqueadas)) then
    return false;
  end if;

  if grau_ordem(i.grau) < grau_ordem(a.grau_minimo) then return false; end if;
  if cardinality(a.cargos) > 0 and not (a.cargos && meus_cargos()) then return false; end if;
  return true;
end
$$;

-- Tudo o que o painel precisa saber do irmão logado, numa chamada só.
create or replace function public.meu_perfil()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', i.id,
    'nome', i.nome,
    'grau', i.grau,
    'situacao', i.situacao,
    'admin', i.admin,
    'cargos', (select coalesce(json_agg(c.nome order by c.ordem), '[]')
               from cargos c where c.codigo = any (meus_cargos())),
    'areas', (select coalesce(json_agg(a.codigo order by a.ordem), '[]')
              from areas a where pode(a.codigo))
  )
  from irmaos i where i.user_id = auth.uid()
$$;

-- ---------- Gatilhos ----------

-- Ao criar a conta (convite), liga ao irmão do quadro com o mesmo e-mail.
create or replace function public.ligar_conta_ao_irmao()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update irmaos set user_id = new.id
  where user_id is null and email is not null and lower(email) = lower(new.email);
  return new;
end
$$;

create trigger ligar_conta_ao_irmao
  after insert or update of email on auth.users
  for each row execute function public.ligar_conta_ao_irmao();

-- No irmão: e-mail em minúsculas, liga a conta se ela já existir,
-- protege o papel de administrador e a ligação da conta.
create or replace function public.irmaos_antes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.email := nullif(lower(trim(new.email)), '');
  new.atualizado_em := now();

  -- Só quem tem as Configurações muda o papel de administrador.
  if (tg_op = 'INSERT' and new.admin) or (tg_op = 'UPDATE' and new.admin is distinct from old.admin) then
    if auth.uid() is not null and not pode('configuracoes') then
      raise exception 'Só quem tem acesso às Configurações muda o papel de administrador.';
    end if;
  end if;

  -- A ligação com a conta é automática (pelo e-mail), nunca à mão.
  if tg_op = 'UPDATE' and auth.uid() is not null then
    if new.email is distinct from old.email then
      new.user_id := null;
    else
      new.user_id := old.user_id;
    end if;
  elsif tg_op = 'INSERT' and auth.uid() is not null then
    new.user_id := null;
  end if;

  if new.user_id is null and new.email is not null then
    select id into new.user_id from auth.users where lower(email) = new.email;
  end if;
  return new;
end
$$;

create trigger irmaos_antes
  before insert or update on public.irmaos
  for each row execute function public.irmaos_antes();

-- Ninguém se tranca para fora: sempre sobra pelo menos um administrador.
create or replace function public.irmaos_ultimo_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from irmaos where admin) then
    raise exception 'A Loja precisa de pelo menos um administrador.';
  end if;
  return null;
end
$$;

create constraint trigger irmaos_ultimo_admin
  after update of admin or delete on public.irmaos
  deferrable initially deferred
  for each row execute function public.irmaos_ultimo_admin();

-- Registro de quem mudou o quê.
create or replace function public.registrar()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into registro (quem, quem_nome, tabela, acao, antes, depois)
  values (
    meu_irmao_id(),
    (select nome from irmaos where user_id = auth.uid()),
    tg_table_name,
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return null;
end
$$;

create trigger registrar after insert or update or delete on public.irmaos
  for each row execute function public.registrar();
create trigger registrar after insert or update or delete on public.cargos_irmao
  for each row execute function public.registrar();
create trigger registrar after insert or update or delete on public.gestoes
  for each row execute function public.registrar();
create trigger registrar after insert or update or delete on public.areas
  for each row execute function public.registrar();
create trigger registrar after insert or update or delete on public.situacoes
  for each row execute function public.registrar();

-- ---------- Regras de acesso (RLS) ----------

alter table public.irmaos       enable row level security;
alter table public.situacoes    enable row level security;
alter table public.cargos       enable row level security;
alter table public.gestoes      enable row level security;
alter table public.cargos_irmao enable row level security;
alter table public.areas        enable row level security;
alter table public.registro     enable row level security;

-- Irmãos: cada um vê o próprio cadastro; fichas de todos só com permissão.
create policy irmaos_ver on public.irmaos for select to authenticated
  using (user_id = auth.uid() or pode('membros_fichas') or pode('membros_editar') or pode('configuracoes'));
create policy irmaos_incluir on public.irmaos for insert to authenticated
  with check (pode('membros_editar') or pode('configuracoes'));
create policy irmaos_alterar on public.irmaos for update to authenticated
  using (pode('membros_editar') or pode('configuracoes'))
  with check (pode('membros_editar') or pode('configuracoes'));
-- Excluir: só administradores, pela função excluir_irmao (05-excluir-irmao.sql).
create policy irmaos_excluir on public.irmaos for delete to authenticated
  using (sou_admin());

-- Listas de apoio: qualquer irmão logado lê; só Configurações muda.
create policy situacoes_ver on public.situacoes for select to authenticated using (meu_irmao_id() is not null);
create policy situacoes_alterar on public.situacoes for update to authenticated
  using (pode('configuracoes')) with check (pode('configuracoes'));

create policy cargos_ver on public.cargos for select to authenticated using (meu_irmao_id() is not null);
create policy cargos_mudar on public.cargos for all to authenticated
  using (pode('configuracoes')) with check (pode('configuracoes'));

create policy gestoes_ver on public.gestoes for select to authenticated using (meu_irmao_id() is not null);
create policy gestoes_mudar on public.gestoes for all to authenticated
  using (pode('configuracoes')) with check (pode('configuracoes'));

create policy cargos_irmao_ver on public.cargos_irmao for select to authenticated using (meu_irmao_id() is not null);
create policy cargos_irmao_mudar on public.cargos_irmao for all to authenticated
  using (pode('configuracoes')) with check (pode('configuracoes'));

create policy areas_ver on public.areas for select to authenticated using (meu_irmao_id() is not null);
create policy areas_alterar on public.areas for update to authenticated
  using (pode('configuracoes')) with check (pode('configuracoes'));

create policy registro_ver on public.registro for select to authenticated using (pode('configuracoes'));

-- Acesso às tabelas pela API: só para quem fez login (as regras acima
-- decidem o resto). Quem não fez login (anon) não recebe nada.
-- O projeto foi criado sem "acesso automático a novas tabelas".
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.irmaos, public.situacoes, public.cargos, public.gestoes,
  public.cargos_irmao, public.areas, public.registro
  to authenticated;
revoke all on
  public.irmaos, public.situacoes, public.cargos, public.gestoes,
  public.cargos_irmao, public.areas, public.registro
  from anon;

-- A chave interna do servidor (usada só pelas Edge Functions, como a de
-- convite) também precisa da liberação. Ela nunca vai para o site.
grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.irmaos, public.situacoes, public.cargos, public.gestoes,
  public.cargos_irmao, public.areas, public.registro
  to service_role;

-- Quem não fez login não chama as funções.
revoke execute on function public.meu_irmao_id(), public.sou_admin(), public.meus_cargos(),
  public.pode(text), public.meu_perfil() from anon, public;
grant execute on function public.meu_irmao_id(), public.sou_admin(), public.meus_cargos(),
  public.pode(text), public.meu_perfil() to authenticated;
revoke execute on function public.ligar_conta_ao_irmao(), public.irmaos_antes(),
  public.irmaos_ultimo_admin(), public.registrar() from anon, authenticated, public;
