// Área dos Irmãos: login e perfil do irmão, usados por todas as páginas.
// Precisa, antes dele: supabase-js (CDN) e assets/config.js.
// Cada página diz no <body data-raiz="..."> o caminho até a raiz do site.
(function () {
  const cfg = window.ALVORADA_CONFIG || {};
  const configurado = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const raiz = document.body.dataset.raiz || "./";
  let cliente = null;

  function obterCliente() {
    if (!configurado) return null;
    if (!cliente) {
      cliente = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" }
      });
    }
    return cliente;
  }

  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const NOMES_GRAU = { AM: "A∴M∴", CM: "C∴M∴", MM: "M∴M∴" };

  function paginaEntrar() {
    return raiz + "irmaos/entrar/index.html?volta=" + encodeURIComponent(location.href);
  }

  // Só volta para páginas do próprio site (evita mandar o irmão para fora).
  function enderecoDeVolta(padrao) {
    const volta = new URLSearchParams(location.search).get("volta");
    if (volta) {
      try {
        const u = new URL(volta, location.href);
        if (u.origin === location.origin && u.protocol === location.protocol) return u.href;
      } catch (_) { /* endereço inválido: usa o padrão */ }
    }
    return padrao;
  }

  function mostrarMensagemPagina(html) {
    const main = document.querySelector("main");
    main.innerHTML = `<section class="secao"><div class="container"><div class="cartao mensagem">${html}</div></div></section>`;
  }

  async function sair() {
    const sb = obterCliente();
    if (sb) await sb.auth.signOut();
    location.href = raiz + "irmaos/entrar/index.html";
  }

  function montarTopo(perfil) {
    const menu = document.querySelector(".topo .menu");
    if (!menu || menu.querySelector(".menu-perfil")) return;
    const span = document.createElement("span");
    span.className = "menu-perfil";
    span.textContent = "Ir∴ " + perfil.nome.split(" ")[0];
    span.title = perfil.nome;
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "menu-sair";
    botao.textContent = "Sair";
    botao.addEventListener("click", sair);
    menu.append(span, botao);
  }

  // Garante o login e devolve o perfil (nome, grau, cargos, áreas permitidas).
  // Devolve null quando a página não deve continuar.
  async function exigirLogin() {
    if (!configurado) {
      mostrarMensagemPagina(
        "<h3>Em construção</h3><p>A Área dos Irmãos vai abrir com login individual de cada Irmão do quadro. Em breve.</p>"
      );
      return null;
    }
    const sb = obterCliente();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      location.replace(paginaEntrar());
      return null;
    }
    const { data: perfil, error } = await sb.rpc("meu_perfil");
    if (error) {
      mostrarMensagemPagina(`<h3>Não foi possível abrir</h3><p>${escapar(error.message)}</p>`);
      return null;
    }
    if (!perfil) {
      mostrarMensagemPagina(
        `<h3>Conta ainda não ligada ao quadro</h3>
         <p>O e-mail <strong>${escapar(session.user.email)}</strong> entrou, mas não está no cadastro de nenhum Irmão do quadro.
         Fale com o Secretário para conferir o seu e-mail.</p>
         <p><button type="button" class="botao" id="botaoSairSemPerfil">Sair</button></p>`
      );
      document.getElementById("botaoSairSemPerfil").addEventListener("click", sair);
      return null;
    }
    perfil.pode = (area) => perfil.areas.includes(area);
    montarTopo(perfil);
    return perfil;
  }

  // Aviso rápido no alto da tela ("Salvo.", erros). Textos que terminam em "…" são de andamento.
  let toastTimer = null;
  function toast(texto, erro) {
    const andamento = !erro && /…$/.test(texto);
    let t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast";
      t.className = "toast";
      t.setAttribute("role", "status");
    }
    // Com uma janela (dialog) aberta, o aviso vai para dentro dela; senão ficaria atrás do fundo escuro.
    const pai = document.querySelector("dialog[open]") || document.body;
    if (t.parentElement !== pai) pai.appendChild(t);
    t.textContent = texto;
    t.className = "toast" + (erro ? " erro" : andamento ? " info" : "");
    t.hidden = false;
    t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; // repete a entrada
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, erro ? 8000 : andamento ? 15000 : 3500);
  }

  window.Alvorada = { configurado, raiz, cliente: obterCliente, exigirLogin, sair, escapar, enderecoDeVolta, NOMES_GRAU, toast };
})();
