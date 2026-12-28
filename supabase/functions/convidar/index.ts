// Edge Function "convidar" (Supabase): envia o convite da Área dos Irmãos.
//
// O site chama esta função com { irmao_id }. Ela:
//  1. confere, com o login de quem chamou, se ele pode abrir as Configurações;
//  2. pega o e-mail do irmão no quadro;
//  3. envia o convite. Se a conta já existe e já foi confirmada, envia o
//     e-mail de "criar senha nova", que serve para reenviar o acesso;
//  4. anota no registro quem convidou quem.
//
// A chave secreta (service role) só existe aqui dentro, no servidor do
// Supabase, nunca no site. Instalação: supabase/LEIA-ME-convites.md.

import { createClient } from "npm:@supabase/supabase-js@2";

const PAGINA_ENTRAR = "https://arlsalvorada130-ship-it.github.io/site-alvorada-130/irmaos/entrar/index.html";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function responder(status: number, corpo: Record<string, unknown>) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder(405, { erro: "Use POST." });

  const url = Deno.env.get("SUPABASE_URL")!;
  const chavePublica = Deno.env.get("SUPABASE_ANON_KEY")!;
  const chaveSecreta = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const autorizacao = req.headers.get("Authorization") ?? "";
  if (!autorizacao.startsWith("Bearer ")) return responder(401, { erro: "Faça login." });

  // Com o login de quem chamou: as regras de acesso do banco valem para ele.
  const comoQuemChamou = createClient(url, chavePublica, {
    global: { headers: { Authorization: autorizacao } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: pode, error: erroPode } = await comoQuemChamou.rpc("pode", { p_area: "configuracoes" });
  if (erroPode || pode !== true) return responder(403, { erro: "Você não tem permissão para convidar." });
  const { data: quem } = await comoQuemChamou.rpc("meu_perfil");

  const { irmao_id } = await req.json().catch(() => ({}));
  if (!irmao_id) return responder(400, { erro: "Faltou dizer qual Irmão convidar." });

  const admin = createClient(url, chaveSecreta, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: irmao, error: erroIrmao } = await admin
    .from("irmaos").select("id, nome, email").eq("id", irmao_id).maybeSingle();
  if (erroIrmao) return responder(500, { erro: erroIrmao.message });
  if (!irmao) return responder(404, { erro: "Irmão não encontrado." });
  if (!irmao.email) return responder(400, { erro: "Grave o e-mail do Irmão antes de convidar." });

  // Convite. Se a conta já existe e já foi confirmada, o Supabase recusa:
  // aí vai o e-mail de criar senha nova, que leva à mesma página.
  let tipo = "convite";
  const { error: erroConvite } = await admin.auth.admin.inviteUserByEmail(irmao.email, { redirectTo: PAGINA_ENTRAR });
  if (erroConvite) {
    if (!/already|registered|exists/i.test(erroConvite.message)) {
      return responder(500, { erro: "O convite não saiu: " + erroConvite.message });
    }
    tipo = "nova_senha";
    const publico = createClient(url, chavePublica, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: erroSenha } = await publico.auth.resetPasswordForEmail(irmao.email, { redirectTo: PAGINA_ENTRAR });
    if (erroSenha) return responder(500, { erro: "O e-mail não saiu: " + erroSenha.message });
  }

  await admin.from("registro").insert({
    quem: quem?.id ?? null,
    quem_nome: quem?.nome ?? null,
    tabela: "convites",
    acao: "INSERT",
    depois: { nome: irmao.nome, email: irmao.email, tipo },
  });

  return responder(200, { ok: true, tipo, email: irmao.email });
});
