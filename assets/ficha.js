// Ficha do irmão: campos, formulário, familiares e foto.
// Usada por irmaos/meu-cadastro/ (o próprio irmão) e irmaos/membros/ (fichas).
// Modos: "proprio" (só os campos do irmão), "editor" (tudo), "leitura" (nada).
// A trava de verdade está no servidor (supabase/07-ficha.sql); aqui é só a tela.
(function () {
  const A = window.Alvorada;
  const esc = A.escapar;

  const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR",
    "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
  const ESTADO_CIVIL = ["Solteiro", "Casado", "União estável", "Divorciado", "Separado", "Viúvo"];
  const ESCOLARIDADE = ["Fundamental incompleto", "Fundamental completo", "Médio incompleto", "Médio completo",
    "Superior incompleto", "Superior completo", "Pós-graduação", "Mestrado", "Doutorado"];
  const PARENTESCO = { conjuge: "Cônjuge", filho: "Filho", filha: "Filha", outro: "Outro" };

  // secr: só o Secretário (ou quem edita membros) corrige.
  const BLOCOS = [
    { titulo: "Identificação", campos: [
      { c: "nome", r: "Nome completo", secr: true, largo: true },
      { c: "nome_tratamento", r: "Nome de tratamento" },
      { c: "cim", r: "CIM", secr: true },
      { c: "data_nascimento", r: "Data de nascimento", tipo: "date" }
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
      { c: "email", r: "E-mail principal (é o do login)", secr: true, tipo: "email", largo: true },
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
      { c: "data_casamento", r: "Data do casamento", tipo: "date" },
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

  // Monta a ficha dentro de "alvo". Devolve { alteracoes(), limparAlteracoes() }.
  function montar(alvo, irmao, { modo, situacoes, cargos }) {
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
          ${b.titulo === "Maçônico" ? `<div class="largo ficha-cargos"><span>Cargos na gestão em vigor</span>
            <p>${cargos && cargos.length ? esc(cargos.join(", ")) : "—"}</p></div>` : ""}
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

  // ---------- Familiares ----------

  async function montarFamiliares(alvo, irmaoId, { podeEditar, toast }) {
    const sb = A.cliente();
    async function carregar() {
      const { data, error } = await sb.from("familiares").select("*").eq("irmao_id", irmaoId).order("criado_em");
      if (error) { alvo.innerHTML = `<p class="aviso">Não carregou os familiares: ${esc(error.message)}</p>`; return; }
      const linha = (f) => `
        <tr data-id="${f ? f.id : ""}">
          <td><select name="parentesco" ${podeEditar ? "" : "disabled"}>${Object.entries(PARENTESCO).map(([k, r]) =>
            `<option value="${k}" ${f && f.parentesco === k ? "selected" : ""}>${r}</option>`).join("")}</select></td>
          <td><input name="nome" value="${esc(f?.nome)}" placeholder="Nome" ${podeEditar ? "" : "disabled"}></td>
          <td><input name="data_nascimento" type="date" value="${esc(f?.data_nascimento)}" ${podeEditar ? "" : "disabled"}></td>
          <td><input name="observacao" value="${esc(f?.observacao)}" placeholder="Observação" ${podeEditar ? "" : "disabled"}></td>
          ${podeEditar ? `<td>${f ? '<button type="button" class="botao-pequeno botao-perigo" data-remover>Remover</button>'
                                  : '<button type="button" class="botao-pequeno" data-incluir>Incluir</button>'}</td>` : ""}
        </tr>`;
      alvo.innerHTML = `
        <fieldset class="ficha-bloco">
          <legend>Familiares</legend>
          <div class="tabela-rolagem"><table class="tabela">
            <thead><tr><th>Parentesco</th><th>Nome</th><th>Nascimento</th><th>Observação</th>${podeEditar ? "<th></th>" : ""}</tr></thead>
            <tbody>${data.map(linha).join("")}${podeEditar ? linha(null) : ""}
              ${!data.length && !podeEditar ? '<tr><td colspan="4">Nenhum familiar cadastrado.</td></tr>' : ""}</tbody>
          </table></div>
        </fieldset>`;
      if (!podeEditar) return;
      alvo.querySelectorAll("tr[data-id]").forEach((tr) => {
        const id = tr.dataset.id;
        const valores = () => Object.fromEntries([...tr.querySelectorAll("[name]")].map((el) => [el.name, el.value.trim() || null]));
        if (id) {
          tr.querySelectorAll("[name]").forEach((el) => el.addEventListener("change", async () => {
            const v = valores();
            if (!v.nome) return toast("O nome do familiar não pode ficar em branco.", true);
            const { error } = await sb.from("familiares").update(v).eq("id", id);
            toast(error ? "Não salvou: " + error.message : "Familiar salvo.", Boolean(error));
          }));
          tr.querySelector("[data-remover]").addEventListener("click", async () => {
            if (!confirm("Remover este familiar?")) return;
            const { error } = await sb.from("familiares").delete().eq("id", id);
            toast(error ? "Não removeu: " + error.message : "Familiar removido.", Boolean(error));
            carregar();
          });
        } else {
          tr.querySelector("[data-incluir]").addEventListener("click", async () => {
            const v = valores();
            if (!v.nome) return toast("Escreva o nome do familiar.", true);
            const { error } = await sb.from("familiares").insert({ ...v, irmao_id: irmaoId });
            toast(error ? "Não incluiu: " + error.message : "Familiar incluído.", Boolean(error));
            carregar();
          });
        }
      });
    }
    await carregar();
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

  async function montarFoto(alvo, irmao, { podeEditar, gravarCaminho, toast }) {
    const sb = A.cliente();
    async function desenhar() {
      const url = irmao.foto_path ? (await urlsDasFotos([irmao.foto_path]))[irmao.foto_path] : null;
      alvo.innerHTML = `
        <div class="ficha-foto">
          ${url ? `<img src="${esc(url)}" alt="Foto do Ir∴ ${esc(irmao.nome)}">` : `<div class="sem-foto">${esc((irmao.nome || "?")[0])}</div>`}
          ${podeEditar ? `<label class="botao-pequeno">${url ? "Trocar foto" : "Enviar foto"}<input type="file" accept="image/*" hidden></label>` : ""}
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
          desenhar();
        } catch (e) {
          toast("A foto não foi salva: " + (e.message || e), true);
        }
      });
    }
    await desenhar();
  }

  window.Ficha = { BLOCOS, PARENTESCO, montar, montarFamiliares, montarFoto, urlsDasFotos };
})();
