-- =====================================================================
-- Fase 2: ficha do irmão, familiares e foto (28/12/2026).
-- Rodar uma vez no SQL Editor. Não traz dados pessoais.
--
-- Quem vê:
--   quadro (nome, grau, cargo, celular, foto): quem tem "Membros: ver o quadro";
--   ficha completa e familiares: o próprio irmão e quem tem
--   "Membros: ver a ficha completa" (ou editar).
-- Quem corrige:
--   o próprio irmão: contato, endereço, dados pessoais e profissionais,
--   familiares e foto (função atualizar_meu_cadastro);
--   Secretário (ou quem tiver "Membros: editar"): tudo, inclusive grau,
--   datas maçônicas e o e-mail principal (que é o do login).
-- =====================================================================

-- ---------- Campos da ficha ----------

alter table public.irmaos rename column telefone to telefone_residencial;

alter table public.irmaos
  add column nome_tratamento text,
  add column data_nascimento date,
  add column foto_path text,
  add column outros_emails text,
  add column celular text,
  add column endereco text,
  add column complemento text,
  add column bairro text,
  add column cidade text,
  add column uf text,
  add column cep text,
  add column estado_civil text,
  add column data_casamento date,
  add column escolaridade text,
  add column profissao text,
  add column aposentado boolean not null default false,
  add column empresa text,
  add column funcao text,
  add column endereco_prof text,
  add column bairro_prof text,
  add column cidade_prof text,
  add column uf_prof text,
  add column cep_prof text,
  add column email_prof text,
  add column telefone_prof text;

-- ---------- Familiares ----------

create table public.familiares (
  id uuid primary key default gen_random_uuid(),
  irmao_id uuid not null references public.irmaos(id) on delete cascade,
  parentesco text not null check (parentesco in ('conjuge', 'filho', 'filha', 'outro')),
  nome text not null,
  data_nascimento date,
  observacao text,
  criado_em timestamptz not null default now()
);

create index familiares_irmao on public.familiares (irmao_id);

create trigger registrar after insert or update or delete on public.familiares
  for each row execute function public.registrar();

alter table public.familiares enable row level security;

create policy familiares_ver on public.familiares for select to authenticated
  using (irmao_id = meu_irmao_id() or pode('membros_fichas') or pode('membros_editar'));
create policy familiares_mudar on public.familiares for all to authenticated
  using ((irmao_id = meu_irmao_id() and pode('meu_cadastro')) or pode('membros_editar'))
  with check ((irmao_id = meu_irmao_id() and pode('meu_cadastro')) or pode('membros_editar'));

grant select, insert, update, delete on public.familiares to authenticated, service_role;
revoke all on public.familiares from anon;

-- ---------- O próprio irmão corrige a ficha ----------
-- Só os campos da lista. Grau, CIM, situação, datas maçônicas, admin e o
-- e-mail principal ficam com o Secretário.

create or replace function public.atualizar_meu_cadastro(p_dados jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  permitidos text[] := array[
    'nome_tratamento', 'data_nascimento', 'foto_path', 'outros_emails', 'celular',
    'telefone_residencial', 'endereco', 'complemento', 'bairro', 'cidade', 'uf', 'cep',
    'estado_civil', 'data_casamento', 'escolaridade', 'profissao', 'aposentado',
    'empresa', 'funcao', 'endereco_prof', 'bairro_prof', 'cidade_prof', 'uf_prof',
    'cep_prof', 'email_prof', 'telefone_prof'];
  chaves text[];
  colunas text;
  v_id uuid := meu_irmao_id();
begin
  if v_id is null or not pode('meu_cadastro') then
    raise exception 'Você não tem permissão para corrigir o cadastro.';
  end if;
  select array_agg(k) into chaves from jsonb_object_keys(p_dados) k;
  if chaves is null then return; end if;
  if not chaves <@ permitidos then
    raise exception 'Estes campos só o Secretário corrige: %',
      (select string_agg(x, ', ') from unnest(chaves) x where x <> all (permitidos));
  end if;
  select string_agg(quote_ident(x), ', ') into colunas from unnest(chaves) x;
  execute format(
    'update irmaos set (%s) = (select %s from jsonb_populate_record(null::irmaos, $1)) where id = $2',
    colunas, colunas)
  using p_dados, v_id;
end
$$;

-- ---------- Quadro para todos os irmãos ----------
-- Só o que todos veem: nome, tratamento, grau, cargos, celular e foto.
-- Quem está em quite placet ou irregular não aparece no quadro.

create or replace function public.quadro_irmaos()
returns table (
  id uuid, nome text, nome_tratamento text, grau text, mestre_instalado boolean,
  situacao text, celular text, foto_path text, cargos text
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not pode('membros_quadro') then
    return;
  end if;
  return query
    select i.id, i.nome, i.nome_tratamento, i.grau, i.mestre_instalado, i.situacao,
           i.celular, i.foto_path,
           (select string_agg(c.nome, ', ' order by c.ordem)
              from cargos_irmao ci
              join gestoes g on g.id = ci.gestao_id
              join cargos c on c.codigo = ci.cargo
             where ci.irmao_id = i.id
               and g.inicio <= current_date and (g.fim is null or g.fim >= current_date))
    from irmaos i
    where i.situacao in ('ativo', 'licenca')
    order by i.nome;
end
$$;

revoke execute on function public.atualizar_meu_cadastro(jsonb), public.quadro_irmaos() from anon, public;
grant execute on function public.atualizar_meu_cadastro(jsonb), public.quadro_irmaos() to authenticated;

-- ---------- Fotos (Storage) ----------
-- Pasta privada "fotos"; cada foto se chama <id do irmão>.jpg.
-- Ver: quem vê o quadro. Trocar: o próprio irmão ou quem edita membros.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy fotos_ver on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (pode('membros_quadro') or name = meu_irmao_id()::text || '.jpg'));
create policy fotos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (
    (name = meu_irmao_id()::text || '.jpg' and pode('meu_cadastro')) or pode('membros_editar')));
create policy fotos_trocar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (
    (name = meu_irmao_id()::text || '.jpg' and pode('meu_cadastro')) or pode('membros_editar')))
  with check (bucket_id = 'fotos' and (
    (name = meu_irmao_id()::text || '.jpg' and pode('meu_cadastro')) or pode('membros_editar')));
create policy fotos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (
    (name = meu_irmao_id()::text || '.jpg' and pode('meu_cadastro')) or pode('membros_editar')));
