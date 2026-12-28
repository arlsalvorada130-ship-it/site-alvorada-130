-- =====================================================================
-- Correção (28/12/2026): libera as tabelas para a chave interna do
-- servidor (service_role), usada pela Edge Function "convidar".
-- O projeto foi criado sem "acesso automático a novas tabelas", então
-- nem a chave interna recebia acesso. Já incluído no 01-estrutura.sql
-- para projetos novos; neste projeto, rodar uma vez no SQL Editor.
-- =====================================================================

grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.irmaos, public.situacoes, public.cargos, public.gestoes,
  public.cargos_irmao, public.areas, public.registro
  to service_role;
