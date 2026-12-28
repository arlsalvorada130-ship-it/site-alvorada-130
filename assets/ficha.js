// Ficha do irmão: cabeçalho, abas, dados, familiares, histórico, presença e foto.
// Usada por irmaos/meu-cadastro/ (o próprio irmão) e irmaos/membros/ (fichas).
// Modos dos dados: "proprio" (só os campos do irmão), "editor" (tudo), "leitura" (nada).
// A trava de verdade está no servidor (supabase/07-ficha.sql e 08-historico.sql); aqui é só a tela.
(function () {
  const A = window.Alvorada;
  const esc = A.escapar;

  const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR",
    "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
  const ESTADO_CIVIL = ["Solteiro", "Casado", "União estável", "Divorciado", "Separado", "Viúvo"];
  const ESCOLARIDADE = ["Fundamental incompleto", "Fundamental completo", "Médio incompleto", "Médio completo",
    "Superior incompleto", "Superior completo", "Pós-graduação", "Mestrado", "Doutorado"];
  const PARENTESCO = { conjuge: "Cônjuge", filho: "Filho", filha: "Filha", outro: "Outro" };
  const TIPOS_HISTORICO = ["Iniciação", "Elevação", "Exaltação", "Instalação", "Filiação", "Filiação por Ato",
    "Regularização", "Reintegração", "Quite Placet", "Diploma de Mestre", "Outro"];
  const FORMAS_ADMISSAO = ["Iniciação", "Filiação", "Filiação por Ato", "Regularização", "Reintegração", "Nomeação"];
  const FORMAS_SAIDA = ["Quite Placet", "Desligado", "Saída sem motivo informado", "Fim de mandato", "Falecimento", "Exclusão"];
  const STATUS_PRESENCA = { presente: "Presente", ausente: "Ausente", justificado: "Justificado" };

  const dataBR = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
  const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  // secr: só o Secretário (ou quem edita membros) corrige.
  const BLOCOS = [
    { titulo: "Identificação", campos: [
      { c: "nome", r: "Nome completo", secr: true, largo: true },
      { c: "nome_tratamento", r: "Nome de tratamento" },
      { c: "cim", r: "CIM", secr: true },
      { c: "data_nascimento", r: "Nascimento", tipo: "date" }
    ] },
    { titulo: "Maçônico", campos: [
      { c: "grau", r: "Grau", secr: true, tipo: "select", opcoes: { AM: "A∴M∴", CM: "C∴M∴", MM: "M∴M∴" } },
      { c: "mestre_instalado", r: "Mestre Instalado", secr: true, tipo: "bool" },
      { c: "situacao", r: "Situação", secr: true, tipo: "situacao" },
      { c: "data_iniciacao", r: "Iniciação", secr: true, tipo: "date" },
      { c: "data_elevacao", r: "Elevação", secr: true, tipo: "date" },
      { c: "data_exaltacao", r: "Exaltação", secr: true, tipo: "date" },
      { c: "data_filiacao", r: "Filiação", secr: true, tipo: "date" },
      { c: "data_instalacao", r: "Instalação", secr: true, tipo: "date" }
    ] },
    { titulo: "Contato", campos: [
      { c: "email", r: "E-mail principal (login)", secr: true, tipo: "email", largo: true },
      { c: "outros_emails", r: "Outros e-mails", largo: true },
      { c: "celular", r: "Celular", tipo: "tel" },
      { c: "telefone_residencial", r: "Telefone residencial", tipo: "tel" }
    ] },
    { titulo: "Endereço residencial", campos: [
      { c: "endereco", r: "Logradouro e número", largo: true },
      { c: "complemento", r: "Complemento" },
      { c: "bairro", r: "Bairro" },
      { c: "cidade", r: "Cidade" },
      { c: "uf", r: "UF", tipo: "uf" },
      { c: "cep", r: "CEP", tipo: "cep" }
    ] },
    { titulo: "Dados pessoais", campos: [
      { c: "estado_civil", r: "Estado civil", tipo: "lista", opcoes: ESTADO_CIVIL },
      { c: "data_casamento", r: "Casamento", tipo: "date" },
      { c: "escolaridade", r: "Escolaridade", tipo: "lista", opcoes: ESCOLARIDADE },
      { c: "profissao", r: "Profissão" },
      { c: "aposentado", r: "Aposentado", tipo: "bool" }
    ] },
    { titulo: "Dados profissionais", campos: [
      { c: "empresa", r: "Empresa / organização" },
      { c: "funcao", r: "Função" },
      { c: "endereco_prof", r: "Endereço", largo: true },
      { c: "bairro_prof", r: "Bairro" },
      { c: "cidade_prof", r: "Cidade" },
      { c: "uf_prof", r: "UF", tipo: "uf" },
      { c: "cep_prof", r: "CEP", tipo: "cep" },
      { c: "email_prof", r: "E-mail profissional", tipo: "email" },
      { c: "telefone_prof", r: "Telefone profissional", tipo: "tel" }
    ] }
  ];

  const editavel = (campo, modo) => modo === "editor" || (modo === "proprio" && !campo.secr);

  function controle(campo, valor, modo, situacoes) {
    const v = valor ?? "";
    const dis = editavel(campo, modo) ? "" : "disabled";
    const nome = `name="${campo.c}" ${dis}`;
    const opcoes = (pares, atual) => `<option value="">—</option>` + pares.map(([k, r]) =>
      `<option value="${esc(k)}" ${String(k) === String(atual) ? "selected" : ""}>${esc(r)}</option>`).join("");
    switch (campo.tipo) {
      case "date": return `<input type="date" ${nome} value="${esc(v)}">`;
      case "bool": return `<select ${nome}><option value="false" ${v ? "" : "selected"}>Não</option><option value="true" ${v ? "selected" : ""}>Sim</option></select>`;
      case "select": return `<select ${nome}>${opcoes(Object.entries(campo.opcoes), v)}</select>`;
      case "lista": return `<select ${nome}>${opcoes(campo.opcoes.map((o) => [o, o]), v)}</select>`;
      case "uf": return `<select ${nome}>${opcoes(UFS.map((u) => [u, u]), v)}</select>`;
      case "situacao": return `<select ${nome}>${(situacoes || []).map((s) =>
        `<option value="${esc(s.codigo)}" ${s.codigo === v ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}</select>`;
      case "tel": return `<input type="tel" ${nome} value="${esc(v)}" placeholder="(48) 90000-0000" inputmode="tel">`;
      case "cep": return `<input ${nome} value="${esc(v)}" placeholder="00000-000" inputmode="numeric" maxlength="9">`;
      case "email": return `<input type="email" ${nome} value="${esc(v)}">`;
      default: return `<input ${nome} value="${esc(v)}">`;
    }
  }

  // Máscaras leves de telefone e CEP enquanto digita.
  function mascarar(input) {
    const so = input.value.replace(/\D/g, "");
    if (input.type === "tel") {
      const d = so.slice(0, 11);
      input.value = d.length <= 2 ? d : d.length <= 6 ? `(${d.slice(0, 2)}) ${d.slice(2)}`
        : d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    } else if (input.name === "cep" || input.name === "cep_prof") {
      const d = so.slice(0, 8);
      input.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    }
  }

  function lerValor(el) {
    const campo = BLOCOS.flatMap((b) => b.campos).find((c) => c.c === el.name);
    if (campo?.tipo === "bool") return el.value === "true";
    const v = el.value.trim();
    return v === "" ? null : v;
  }

  // ---------- Dados (formulário) ----------
  // Monta a ficha dentro de "alvo". Devolve { alteracoes(), limparAlteracoes() }.
  function montar(alvo, irmao, { modo, situacoes }) {
    const original = { ...irmao };
    alvo.innerHTML = BLOCOS.map((b) => `
      <fieldset class="ficha-bloco">
        <legend>${esc(b.titulo)}</legend>
        <div class="ficha-campos">
          ${b.campos.map((c) => `
            <label class="${c.largo ? "largo" : ""} ${editavel(c, modo) ? "" : "travado"}">
              <span>${esc(c.r)}${modo === "proprio" && c.secr ? ' <small title="Só o Secretário corrige">🔒</small>' : ""}</span>
              ${controle(c, irmao[c.c], modo, situacoes)}
            </label>`).join("")}
        </div>
      </fieldset>`).join("");
    alvo.querySelectorAll("input[type=tel], input[name=cep], input[name=cep_prof]").forEach((i) =>
      i.addEventListener("input", () => mascarar(i)));
    return {
      alteracoes() {
        const mudou = {};
        alvo.querySelectorAll("[name]:not([disabled])").forEach((el) => {
          const v = lerValor(el);
          const antes = original[el.name] ?? (typeof v === "boolean" ? false : null);
          if (String(v ?? "") !== String(antes ?? "")) mudou[el.name] = v;
        });
        return mudou;
      },
      limparAlteracoes(novos) { Object.assign(original, novos); }
    };
  }

  // Botão "Salvar" com estado: conta o que mudou, mostra "Salvando…" e "✓ Salvo às 02:51".
  function ligarSalvar({ form, botao, estado, ficha, gravar }) {
    let salvoEm = "";
    const marcar = () => {
      const n = Object.keys(ficha().alteracoes()).length;
      botao.disabled = !n;
      estado.className = "estado-salvar" + (n ? " pendente" : salvoEm ? " salvo" : "");
      estado.textContent = n ? `${n} ${n === 1 ? "campo alterado" : "campos alterados"}, ainda não salvos`
        : salvoEm ? `✓ Salvo às ${salvoEm}` : "Nenhuma alteração";
    };
    form.addEventListener("input", marcar);
    form.addEventListener("change", marcar);
    botao.addEventListener("click", async () => {
      const mudou = ficha().alteracoes();
      if (!Object.keys(mudou).length) return;
      const texto = botao.textContent;
      botao.disabled = true;
      botao.textContent = "Salvando…";
      const erro = await gravar(mudou);
      botao.textContent = texto;
      if (erro === false) { marcar(); return; } // cancelado
      if (erro) { A.toast("Não salvou: " + (erro.message || erro), true); marcar(); return; }
      ficha().limparAlteracoes(mudou);
      salvoEm = hora();
      marcar();
      A.toast("Alterações salvas.");
    });
    marcar();
    return { marcar, pendente: () => Object.keys(ficha().alteracoes()).length > 0 };
  }

  // ---------- Cabeçalho do irmão ----------

  function anel(freq) {
    if (!freq || !Number(freq.sessoes)) {
      return `<div class="anel vazio" title="Ainda não há sessões lançadas"><strong>—</strong><span>presença</span></div>`;
    }
    const p = Number(freq.percentual);
    const cor = p >= 75 ? "var(--ok)" : p >= 50 ? "var(--ouro)" : "var(--perigo)";
    return `<div class="anel" style="--p:${p};--cor:${cor}" title="${freq.presentes} presenças em ${freq.sessoes} sessões${Number(freq.justificadas) ? `, ${freq.justificadas} justificadas` : ""}">
      <strong>${p}%</strong><span>${freq.presentes}/${freq.sessoes}</span></div>`;
  }

  function cabecalho(alvo, irmao, { cargos = [], freq, situacoes = [] }) {
    const situacao = situacoes.find((s) => s.codigo === irmao.situacao);
    const chips = [
      `<span class="chip chip-grau">${esc(A.NOMES_GRAU[irmao.grau] || "—")}</span>`,
      irmao.mestre_instalado ? `<span class="chip chip-grau">M∴I∴</span>` : "",
      irmao.cim ? `<span class="chip">CIM ${esc(irmao.cim)}</span>` : "",
      ...cargos.map((c) => `<span class="chip chip-cargo">${esc(c)}</span>`),
      irmao.situacao && irmao.situacao !== "ativo" ? `<span class="chip chip-alerta">${esc(situacao?.nome || irmao.situacao)}</span>` : ""
    ].join("");
    alvo.innerHTML = `
      <div class="ficha-cabecalho">
        <div class="fc-foto"></div>
        <div class="fc-info">
          <h2>Ir∴ ${esc(irmao.nome)}</h2>
          ${irmao.nome_tratamento ? `<p class="fc-tratamento">${esc(irmao.nome_tratamento)}</p>` : ""}
          <div class="chips">${chips}</div>
        </div>
        <div class="fc-freq">${anel(freq)}</div>
      </div>`;
    return alvo.querySelector(".fc-foto");
  }

  // ---------- Abas ----------
  // abas: [{ id, titulo, elemento?, montar?(painel) }]; o painel monta na primeira vez que abre.
  function montarAbas(alvo, abas) {
    alvo.innerHTML = `
      <div class="abas abas-ficha" role="tablist">
        ${abas.map((a) => `<button type="button" role="tab" data-aba="${a.id}">${esc(a.titulo)}</button>`).join("")}
      </div>
      ${abas.map((a) => `<div class="painel" role="tabpanel" data-painel="${a.id}" hidden></div>`).join("")}`;
    const montados = new Set();
    function ir(id) {
      alvo.querySelectorAll("[data-aba]").forEach((b) => {
        const ativa = b.dataset.aba === id;
        b.classList.toggle("ativa", ativa);
        b.setAttribute("aria-selected", ativa);
      });
      alvo.querySelectorAll("[data-painel]").forEach((p) => { p.hidden = p.dataset.painel !== id; });
      if (montados.has(id)) return;
      montados.add(id);
      const aba = abas.find((a) => a.id === id);
      const painel = alvo.querySelector(`[data-painel="${id}"]`);
      if (aba.elemento) { painel.append(aba.elemento); aba.elemento.hidden = false; }
      if (aba.montar) aba.montar(painel);
    }
    alvo.querySelector(".abas").addEventListener("click", (e) => {
      const b = e.target.closest("[data-aba]");
      if (b) ir(b.dataset.aba);
    });
    ir(abas[0].id);
    return { ir };
  }

  // ---------- Tabelas do histórico ----------
  // Cada linha grava sozinha ao mudar um campo; a última linha inclui uma nova.

  const TABELAS = {
    familiares: { titulo: "Familiares", ordem: "criado_em", vazio: "Nenhum familiar cadastrado.", colunas: [
      { c: "parentesco", r: "Parentesco", tipo: "select", opcoes: PARENTESCO, padrao: "conjuge" },
      { c: "nome", r: "Nome", obrig: true, largo: true },
      { c: "data_nascimento", r: "Nascimento", tipo: "date" },
      { c: "observacao", r: "Observação" }] },
    cargos_exercidos: { titulo: "Cargos exercidos", ordem: "inicio", vazio: "Nenhum cargo lançado.", colunas: [
      { c: "cargo", r: "Cargo", obrig: true, lista: "cargos", largo: true },
      { c: "inicio", r: "Início", tipo: "date" },
      { c: "fim", r: "Fim", tipo: "date" },
      { c: "loja", r: "Loja", padrao: "Alvorada" },
      { c: "loja_numero", r: "Nº", curto: true, padrao: "130" },
      { c: "observacao", r: "Observação" }] },
    condecoracoes: { titulo: "Condecorações", ordem: "data", vazio: "Nenhuma condecoração lançada.", colunas: [
      { c: "nome", r: "Condecoração", obrig: true, largo: true },
      { c: "data", r: "Data", tipo: "date" },
      { c: "observacao", r: "Observação", largo: true }] },
    visitacoes: { titulo: "Visitações", ordem: "data", vazio: "Nenhuma visitação lançada.", colunas: [
      { c: "data", r: "Data", tipo: "date", obrig: true },
      { c: "loja", r: "Loja visitada", obrig: true, largo: true },
      { c: "loja_numero", r: "Nº", curto: true },
      { c: "oriente", r: "Oriente" },
      { c: "observacao", r: "Observação" }] },
    admissoes: { titulo: "Admissões", ordem: "data_admissao", vazio: "Nenhuma admissão lançada.", anexo: true, colunas: [
      { c: "data_admissao", r: "Admissão", tipo: "date" },
      { c: "data_saida", r: "Saída", tipo: "date" },
      { c: "forma_admissao", r: "Como foi admitido", lista: FORMAS_ADMISSAO },
      { c: "forma_saida", r: "Forma de saída", lista: FORMAS_SAIDA },
      { c: "loja", r: "Loja", obrig: true },
      { c: "loja_numero", r: "Nº", curto: true },
      { c: "observacao", r: "Observação" }] },
    historico_maconico: { titulo: "Histórico maçônico", ordem: "data_inicial", vazio: "Nada lançado no histórico.", colunas: [
      { c: "data_inicial", r: "Data", tipo: "date" },
      { c: "data_final", r: "Até", tipo: "date" },
      { c: "tipo", r: "Tipo", obrig: true, lista: TIPOS_HISTORICO },
      { c: "organizacao", r: "Loja / organização" },
      { c: "observacao", r: "Observação", largo: true }] },
    licencas: { titulo: "Licenças", ordem: "inicio", vazio: "Nenhuma licença.", colunas: [
      { c: "inicio", r: "Início", tipo: "date", obrig: true },
      { c: "fim", r: "Fim", tipo: "date" },
      { c: "motivo", r: "Motivo", largo: true }] }
  };

  let contadorListas = 0;

  async function montarTabela(alvo, nome, irmaoId, { podeEditar, listas = {}, antes = "" }) {
    const cfg = TABELAS[nome];
    const sb = A.cliente();
    const toast = A.toast;
    const idLista = {};
    const datalists = cfg.colunas.filter((c) => c.lista && podeEditar).map((c) => {
      const opcoes = Array.isArray(c.lista) ? c.lista : listas[c.lista] || [];
      idLista[c.c] = "lista-" + nome + "-" + c.c + "-" + (++contadorListas);
      return `<datalist id="${idLista[c.c]}">${opcoes.map((o) => `<option value="${esc(o)}">`).join("")}</datalist>`;
    }).join("");

    const texto = (c, v) => c.tipo === "date" ? dataBR(v) : c.tipo === "select" ? (c.opcoes[v] || v || "") : (v ?? "");
    const campo = (c, v) => {
      if (c.tipo === "select") return `<select name="${c.c}">${Object.entries(c.opcoes).map(([k, r]) =>
        `<option value="${k}" ${(v ?? c.padrao) === k ? "selected" : ""}>${esc(r)}</option>`).join("")}</select>`;
      return `<input name="${c.c}" ${c.tipo === "date" ? 'type="date"' : ""} value="${esc(v ?? "")}"
        ${idLista[c.c] ? `list="${idLista[c.c]}"` : ""} ${c.curto ? 'class="curto"' : ""} placeholder="${esc(c.r)}${c.obrig ? " *" : ""}">`;
    };

    async function carregar() {
      const { data, error } = await sb.from(nome).select("*").eq("irmao_id", irmaoId).order(cfg.ordem, { ascending: true, nullsFirst: true });
      if (error) { alvo.innerHTML = `<p class="aviso">Não carregou ${esc(cfg.titulo.toLowerCase())}: ${esc(error.message)}</p>`; return; }
      const linhas = [...data].sort((a, b) => String(a[cfg.ordem] ?? "").localeCompare(String(b[cfg.ordem] ?? "")));
      const anexo = (l) => {
        if (!cfg.anexo) return "";
        const abrir = l.anexo_path ? `<button type="button" class="link-anexo" data-abrir="${esc(l.anexo_path)}">📎 Abrir</button>` : "";
        const enviar = podeEditar ? `<label class="botao-pequeno">${l.anexo_path ? "Trocar" : "Anexar"}<input type="file" accept="application/pdf,image/*" hidden data-anexar></label>` : "";
        return `<td class="col-anexo">${abrir || enviar ? abrir + enviar : '<span class="ajuda">—</span>'}</td>`;
      };
      const linhaLeitura = (l) => `<tr>${cfg.colunas.map((c) => `<td>${esc(texto(c, l[c.c]))}</td>`).join("")}${anexo(l)}</tr>`;
      const linhaEditar = (l) => `
        <tr data-id="${l ? l.id : ""}" class="${l ? "" : "linha-nova"}">
          ${cfg.colunas.map((c) => `<td class="${c.largo ? "col-larga" : ""}">${campo(c, l ? l[c.c] : c.padrao)}</td>`).join("")}
          ${cfg.anexo ? (l ? anexo(l) : "<td></td>") : ""}
          <td class="col-acao">${l ? '<button type="button" class="botao-icone" data-remover title="Remover" aria-label="Remover">✕</button>'
                                    : '<button type="button" class="botao-pequeno botao-incluir" data-incluir>+ Incluir</button>'}</td>
        </tr>`;
      alvo.innerHTML = `
        ${antes}
        ${datalists}
        <div class="tabela-rolagem"><table class="tabela tabela-historico">
          <thead><tr>${cfg.colunas.map((c) => `<th>${esc(c.r)}</th>`).join("")}${cfg.anexo ? "<th>Anexo</th>" : ""}${podeEditar ? "<th></th>" : ""}</tr></thead>
          <tbody>
            ${podeEditar ? linhas.map(linhaEditar).join("") + linhaEditar(null) : linhas.map(linhaLeitura).join("")}
            ${!linhas.length && !podeEditar ? `<tr><td colspan="${cfg.colunas.length + (cfg.anexo ? 1 : 0)}" class="vazio">${esc(cfg.vazio)}</td></tr>` : ""}
          </tbody>
        </table></div>`;

      alvo.querySelectorAll("[data-abrir]").forEach((b) => b.addEventListener("click", async () => {
        const { data: d, error: e } = await sb.storage.from("documentos").createSignedUrl(b.dataset.abrir, 300);
        if (e) return toast("Não abriu o anexo: " + e.message, true);
        window.open(d.signedUrl, "_blank", "noopener");
      }));
      if (!podeEditar) return;

      alvo.querySelectorAll("tr[data-id]").forEach((tr) => {
        const id = tr.dataset.id;
        const valores = () => Object.fromEntries([...tr.querySelectorAll("[name]")].map((el) => [el.name, el.value.trim() || null]));
        const faltando = (v) => cfg.colunas.filter((c) => c.obrig && !v[c.c]).map((c) => c.r);
        if (id) {
          tr.querySelectorAll("[name]").forEach((el) => el.addEventListener("change", async () => {
            const v = valores();
            const falta = faltando(v);
            if (falta.length) return toast(`Preencha: ${falta.join(", ")}.`, true);
            const { error: e } = await sb.from(nome).update(v).eq("id", id);
            if (e) return toast("Não salvou: " + e.message, true);
            tr.classList.remove("piscou"); void tr.offsetWidth; tr.classList.add("piscou");
            toast("Salvo.");
          }));
          tr.querySelector("[data-remover]").addEventListener("click", async () => {
            if (!confirm("Remover esta linha?")) return;
            const { error: e } = await sb.from(nome).delete().eq("id", id);
            toast(e ? "Não removeu: " + e.message : "Removido.", Boolean(e));
            carregar();
          });
          const arquivo = tr.querySelector("[data-anexar]");
          if (arquivo) arquivo.addEventListener("change", async () => {
            const f = arquivo.files[0];
            if (!f) return;
            if (f.size > 10 * 1024 * 1024) return toast("O anexo passa de 10 MB.", true);
            const ext = (f.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "");
            const caminho = `${irmaoId}/${id}-${Date.now()}.${ext}`;
            toast("Enviando o anexo…");
            const { error: e1 } = await sb.storage.from("documentos").upload(caminho, f, { contentType: f.type || undefined });
            if (e1) return toast("Não enviou: " + e1.message, true);
            const antigo = data.find((l) => l.id === id)?.anexo_path;
            const { error: e2 } = await sb.from(nome).update({ anexo_path: caminho }).eq("id", id);
            if (e2) return toast("Enviou, mas não ligou à linha: " + e2.message, true);
            if (antigo) await sb.storage.from("documentos").remove([antigo]);
            toast("Anexo salvo.");
            carregar();
          });
        } else {
          const incluir = async () => {
            const v = valores();
            const falta = faltando(v);
            if (falta.length) return toast(`Preencha: ${falta.join(", ")}.`, true);
            const { error: e } = await sb.from(nome).insert({ ...v, irmao_id: irmaoId });
            if (e) return toast("Não incluiu: " + e.message, true);
            toast("Incluído.");
            await carregar();
            alvo.querySelector(".linha-nova [name]")?.focus();
          };
          tr.querySelector("[data-incluir]").addEventListener("click", incluir);
          tr.querySelectorAll("input").forEach((el) => el.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); incluir(); }
          }));
        }
      });
    }
    await carregar();
  }

  // ---------- Cargos: os da Alvorada (pelas gestões) + os lançados ----------

  async function montarCargos(alvo, irmaoId, { podeEditar }) {
    const sb = A.cliente();
    const [ci, ge, ca] = await Promise.all([
      sb.from("cargos_irmao").select("*").eq("irmao_id", irmaoId),
      sb.from("gestoes").select("*"),
      sb.from("cargos").select("*").order("ordem")
    ]);
    const gestoes = Object.fromEntries((ge.data || []).map((g) => [g.id, g]));
    const cargos = ca.data || [];
    const nomeCargo = Object.fromEntries(cargos.map((c) => [c.codigo, c.nome]));
    const hoje = new Date().toISOString().slice(0, 10);
    const daGestao = (ci.data || []).map((x) => ({ ...x, g: gestoes[x.gestao_id] || {} }))
      .sort((a, b) => String(b.g.inicio || "").localeCompare(String(a.g.inicio || "")));
    const antes = daGestao.length ? `
      <h4 class="subtitulo-painel">Na Alvorada nº 130 <small>(pelas gestões, em Configurações)</small></h4>
      <div class="tabela-rolagem"><table class="tabela tabela-historico">
        <thead><tr><th>Cargo</th><th>Gestão</th><th>Início</th><th>Fim</th></tr></thead>
        <tbody>${daGestao.map((x) => {
          const vigente = x.g.inicio <= hoje && (!x.g.fim || x.g.fim >= hoje);
          return `<tr><td><strong>${esc(nomeCargo[x.cargo] || x.cargo)}</strong>${vigente ? ' <span class="chip chip-ok">em vigor</span>' : ""}</td>
            <td>${esc(x.g.nome || "")}</td><td>${dataBR(x.g.inicio)}</td><td>${dataBR(x.g.fim)}</td></tr>`;
        }).join("")}</tbody>
      </table></div>
      <h4 class="subtitulo-painel">Outros cargos exercidos <small>(gestões anteriores e outras lojas)</small></h4>` : "";
    await montarTabela(alvo, "cargos_exercidos", irmaoId, { podeEditar, listas: { cargos: cargos.map((c) => c.nome) }, antes });
  }

  // ---------- Presença ----------

  async function montarPresenca(alvo, irmaoId, { podeEditar, freq }) {
    const sb = A.cliente();
    const [{ data: pres, error }, { data: sess }] = await Promise.all([
      sb.from("presencas").select("*").eq("irmao_id", irmaoId),
      sb.from("sessoes").select("*").order("data", { ascending: false })
    ]);
    if (error) { alvo.innerHTML = `<p class="aviso">Não carregou a presença: ${esc(error.message)}</p>`; return; }
    const porSessao = Object.fromEntries((sess || []).map((s) => [s.id, s]));
    const linhas = (pres || []).map((p) => ({ ...p, s: porSessao[p.sessao_id] || {} }))
      .sort((a, b) => String(b.s.data || "").localeCompare(String(a.s.data || "")));
    if (!linhas.length) {
      alvo.innerHTML = `<div class="vazio-grande"><strong>Nenhuma sessão lançada ainda.</strong>
        <p>Na próxima etapa, as presenças entram a partir dos balaústres (a lista de ausentes lavrada pelo Chanc∴).
        Depois disso, o percentual aparece aqui e no quadro.</p></div>`;
      return;
    }
    const n = (k) => linhas.filter((l) => l.status === k).length;
    alvo.innerHTML = `
      <div class="resumo-presenca">
        <div><strong>${freq ? freq.percentual + "%" : "—"}</strong><span>frequência</span></div>
        <div><strong>${n("presente")}</strong><span>presenças</span></div>
        <div><strong>${n("ausente")}</strong><span>ausências</span></div>
        <div><strong>${n("justificado")}</strong><span>justificadas</span></div>
        <div><strong>${linhas.length}</strong><span>sessões</span></div>
      </div>
      <div class="tabela-rolagem"><table class="tabela tabela-historico">
        <thead><tr><th>Data</th><th>Grau</th><th>Sessão</th><th>Balaústre</th><th>Situação</th></tr></thead>
        <tbody>${linhas.map((l) => `<tr data-sessao="${l.sessao_id}">
          <td>${dataBR(l.s.data)}</td><td>${esc(A.NOMES_GRAU[l.s.grau] || "")}</td><td>${esc(l.s.tipo || "")}</td>
          <td>${l.s.balaustre_numero ? "nº " + esc(l.s.balaustre_numero) : ""}</td>
          <td>${podeEditar ? `<select data-status>${Object.entries(STATUS_PRESENCA).map(([k, r]) =>
              `<option value="${k}" ${l.status === k ? "selected" : ""}>${r}</option>`).join("")}</select>`
            : `<span class="presenca presenca-${l.status}">${STATUS_PRESENCA[l.status]}</span>`}</td></tr>`).join("")}
        </tbody></table></div>`;
    if (!podeEditar) return;
    alvo.querySelectorAll("[data-status]").forEach((sel) => sel.addEventListener("change", async () => {
      const sessao = sel.closest("tr").dataset.sessao;
      const { error: e } = await sb.from("presencas").update({ status: sel.value }).eq("sessao_id", sessao).eq("irmao_id", irmaoId);
      A.toast(e ? "Não salvou: " + e.message : "Presença atualizada.", Boolean(e));
    }));
  }

  // As abas de histórico de um irmão, prontas para montarAbas.
  // editaTudo: Secretário; editaProprio: o irmão lança cargos, condecorações e visitações;
  // editaFamiliares: o irmão (ou o Secretário) mexe nos familiares.
  function abasDoHistorico(irmaoId, { editaTudo, editaProprio, editaFamiliares, freq }) {
    const proprio = editaTudo || editaProprio;
    return [
      { id: "familiares", titulo: "Familiares", montar: (p) => montarTabela(p, "familiares", irmaoId, { podeEditar: editaFamiliares }) },
      { id: "cargos", titulo: "Cargos", montar: (p) => montarCargos(p, irmaoId, { podeEditar: proprio }) },
      { id: "condecoracoes", titulo: "Condecorações", montar: (p) => montarTabela(p, "condecoracoes", irmaoId, { podeEditar: proprio }) },
      { id: "presenca", titulo: "Presença", montar: (p) => montarPresenca(p, irmaoId, { podeEditar: editaTudo, freq }) },
      { id: "visitacoes", titulo: "Visitações", montar: (p) => montarTabela(p, "visitacoes", irmaoId, { podeEditar: proprio }) },
      { id: "admissoes", titulo: "Admissões", montar: (p) => montarTabela(p, "admissoes", irmaoId, { podeEditar: editaTudo }) },
      { id: "historico", titulo: "Histórico", montar: (p) => montarTabela(p, "historico_maconico", irmaoId, { podeEditar: editaTudo }) },
      { id: "licencas", titulo: "Licenças", montar: (p) => montarTabela(p, "licencas", irmaoId, { podeEditar: editaTudo }) }
    ];
  }

  async function frequenciaDe(irmaoId) {
    const { data } = await A.cliente().rpc("frequencia_irmaos");
    return (data || []).find((f) => f.irmao_id === irmaoId) || null;
  }

  // ---------- Foto ----------

  async function urlsDasFotos(caminhos) {
    const lista = [...new Set(caminhos.filter(Boolean))];
    if (!lista.length) return {};
    const { data } = await A.cliente().storage.from("fotos").createSignedUrls(lista, 3600);
    return Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
  }

  // Reduz a foto para no máximo 480 px e JPEG, antes de enviar.
  function reduzirImagem(arquivo) {
    return new Promise((resolver, rejeitar) => {
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, 480 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => (b ? resolver(b) : rejeitar(new Error("não foi possível ler a imagem"))), "image/jpeg", 0.85);
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => rejeitar(new Error("o arquivo não é uma imagem"));
      img.src = URL.createObjectURL(arquivo);
    });
  }

  async function montarFoto(alvo, irmao, { podeEditar, gravarCaminho }) {
    const sb = A.cliente();
    const toast = A.toast;
    async function desenhar(versao) {
      let url = irmao.foto_path ? (await urlsDasFotos([irmao.foto_path]))[irmao.foto_path] : null;
      if (url && versao) url += (url.includes("?") ? "&" : "?") + "v=" + versao;
      alvo.innerHTML = `
        <div class="ficha-foto">
          ${url ? `<img src="${esc(url)}" alt="Foto do Ir∴ ${esc(irmao.nome)}">` : `<div class="sem-foto">${esc((irmao.nome || "?")[0])}</div>`}
          ${podeEditar ? `<label class="foto-trocar" title="${url ? "Trocar foto" : "Enviar foto"}">📷<span>${url ? "Trocar" : "Enviar foto"}</span><input type="file" accept="image/*" hidden></label>` : ""}
        </div>`;
      const input = alvo.querySelector("input[type=file]");
      if (!input) return;
      input.addEventListener("change", async () => {
        const arquivo = input.files[0];
        if (!arquivo) return;
        try {
          toast("Enviando a foto…");
          const blob = await reduzirImagem(arquivo);
          const caminho = irmao.id + ".jpg";
          const { error } = await sb.storage.from("fotos").upload(caminho, blob, { upsert: true, contentType: "image/jpeg" });
          if (error) throw error;
          if (irmao.foto_path !== caminho) {
            const erro = await gravarCaminho(caminho);
            if (erro) throw erro;
            irmao.foto_path = caminho;
          }
          toast("Foto salva.");
          desenhar(Date.now());
        } catch (e) {
          toast("A foto não foi salva: " + (e.message || e), true);
        }
      });
    }
    await desenhar();
  }

  window.Ficha = {
    BLOCOS, PARENTESCO, TABELAS, dataBR,
    montar, ligarSalvar, cabecalho, montarAbas, abasDoHistorico, montarTabela, frequenciaDe,
    montarFoto, urlsDasFotos
  };
})();
