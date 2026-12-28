# Convites pelo site: instalação no Supabase

Feito uma vez. Depois, o botão **Convidar** em Configurações → Irmãos e contas
envia o convite sozinho.

## 1. Função do banco

SQL Editor → New query → colar `03-convites.sql` → Run.
Ela mostra, em Configurações, se o Irmão foi convidado e quando foi o último
login. Só quem tem acesso às Configurações recebe essas datas.

## 2. Função de convite (Edge Function)

1. No Supabase: **Edge Functions → Deploy a new function → Via Editor**.
2. Nome da função: `convidar` (exatamente assim).
3. Apagar o código de exemplo, colar `functions/convidar/index.ts` e clicar em
   **Deploy function**.
4. Na função, aba **Details** (ou Settings): **desligar "Verify JWT"** e salvar.
   A própria função confere o login e a permissão de quem chamou; a
   verificação automática do Supabase recusa as chaves novas do projeto.

A chave secreta que envia o convite já existe dentro do Supabase
(`SUPABASE_SERVICE_ROLE_KEY`): não é preciso copiar nenhuma chave.

## Se mudar o endereço do site

Trocar `PAGINA_ENTRAR` no `index.ts` (e fazer Deploy de novo) e também o
Site URL e as Redirect URLs em Authentication → URL Configuration.
