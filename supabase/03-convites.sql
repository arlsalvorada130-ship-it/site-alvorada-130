-- =====================================================================
-- Fase 1, parte 2: situação da conta de cada irmão (convite e login).
-- Rodar no SQL Editor do Supabase, uma vez, depois do 01-estrutura.sql.
--
-- As datas ficam em auth.users, que o site não lê direto. Esta função
-- entrega só o necessário, e só para quem tem acesso às Configurações.
-- =====================================================================

create or replace function public.contas_irmaos()
returns table (
  irmao_id uuid,
  conta_criada_em timestamptz,
  convidado_em timestamptz,
  confirmado_em timestamptz,
  ultimo_login timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not pode('configuracoes') then
    return;
  end if;
  return query
    select i.id, u.created_at, u.invited_at, u.email_confirmed_at, u.last_sign_in_at
    from irmaos i
    join auth.users u on u.id = i.user_id;
end
$$;

revoke execute on function public.contas_irmaos() from anon, public;
grant execute on function public.contas_irmaos() to authenticated;
