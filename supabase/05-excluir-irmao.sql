-- =====================================================================
-- Excluir um irmão do quadro: só administradores (28/12/2026).
-- Rodar uma vez no SQL Editor, depois do 01-estrutura.sql.
-- Projeto novo: rodar 01, 02 (quadro), 03 e 05 (o 04 já está no 01).
--
-- Apaga o cadastro, os cargos dele (em cascata) e a conta de acesso,
-- para não sobrar um login solto. Fica no registro quem excluiu e os
-- dados que o cadastro tinha.
-- =====================================================================

drop policy if exists irmaos_excluir on public.irmaos;
create policy irmaos_excluir on public.irmaos for delete to authenticated
  using (sou_admin());

create or replace function public.excluir_irmao(p_irmao uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_conta uuid;
begin
  if not sou_admin() then
    raise exception 'Só administradores excluem Irmãos do quadro.';
  end if;
  if p_irmao = meu_irmao_id() then
    raise exception 'Você não pode excluir o seu próprio cadastro.';
  end if;
  select user_id into v_conta from irmaos where id = p_irmao;
  if not found then
    raise exception 'Irmão não encontrado.';
  end if;
  delete from irmaos where id = p_irmao;
  if v_conta is not null then
    delete from auth.users where id = v_conta;
  end if;
end
$$;

revoke execute on function public.excluir_irmao(uuid) from anon, public;
grant execute on function public.excluir_irmao(uuid) to authenticated;
