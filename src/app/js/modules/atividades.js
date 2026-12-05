// ─── Atividades Module ──────────────────────────────────────
const AtividadesModule = {
  async render() {
    const container = document.getElementById("main-content");

    try {
      const [obras, atividades, estimativas] = await Promise.all([
        API.getObras(),
        API.getAtividades(),
        API.getEstimativas(),
      ]);

      DB.obras = obras;
      DB.atividades = atividades;
      DB.estimativas = estimativas;

      container.innerHTML = `
                <div class="page-header">
                    <div>
                        <h1>Actividades</h1>
                        <p class="subtitle">Registo de actividades executadas nas obras</p>
                    </div>
                    <div class="page-actions">
                        <button class="btn btn-primary" onclick="AtividadesModule.openCreateModal()">
                            <i data-lucide="plus"></i> Nova Actividade
                        </button>
                    </div>
                </div>

                <div class="search-bar">
                    <div class="search-wrapper">
                        <i data-lucide="search"></i>
                        <input type="text" placeholder="Pesquisar actividade..." id="searchAtividade">
                    </div>

                    <select id="filterObra">
                        <option value="">Todas as obras</option>
                        ${DB.obras
                          .map(
                            (o) => `
                            <option value="${o.id}">${o.nome}</option>
                        `,
                          )
                          .join("")}
                    </select>

                    <select id="filterFase">
                        <option value="">Todas as fases</option>
                        <option value="Estrutura">Estrutura</option>
                        <option value="Alvenaria">Alvenaria</option>
                        <option value="Revestimento">Revestimento</option>
                        <option value="Instalações">Instalações</option>
                        <option value="Acabamentos">Acabamentos</option>
                    </select>
                </div>

                <div id="atividadesTable">
                    ${this.renderTable()}
                </div>
            `;

      document
        .getElementById("searchAtividade")
        .addEventListener("input", () => this.filter());

      document
        .getElementById("filterObra")
        .addEventListener("change", () => this.filter());

      document
        .getElementById("filterFase")
        .addEventListener("change", () => this.filter());

      lucide.createIcons();
      this.updateCounts();
    } catch (error) {
      console.error("Erro ao carregar actividades:", error);
      showToast(error.message, "error");
    }
  },

  renderTable(obraId = null, embedded = false, lista = null) {
    let atividades = lista || DB.atividades;

    if (obraId !== null) {
      atividades = atividades.filter(
        (a) => Number(a.obraId) === Number(obraId),
      );
    }

    if (atividades.length === 0) {
      return `
                <div class="empty-state">
                    <div class="icon"><i data-lucide="clipboard-list"></i></div>
                    <h3>Nenhuma actividade registada</h3>
                    <p>Registe a primeira actividade para começar a estimar resíduos</p>
                </div>
            `;
    }

    return `
            <div class="table-container">
                <div class="table-header">
                    <h3>${embedded ? "" : "Todas as Actividades"}</h3>
                    <span style="font-size:0.8rem;color:var(--text-muted)">
                        ${atividades.length} registos
                    </span>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>Data</th>
                            ${!embedded ? "<th>Obra</th>" : ""}
                            <th>Fase</th>
                            <th>Actividade</th>
                            <th>Quantidade</th>
                            <th>Estimativa</th>
                            <th>Ações</th>
                        </tr>
                    </thead>

                    <tbody>
                       ${atividades
                         .map((a) => {
                           const obra = getObraById(a.obraId);

                           const estimativa = DB.estimativas.find(
                             (e) => Number(e.id) === Number(a.id),
                           );

                           return `
        <tr>
            <td>${a.data || "—"}</td>

            ${
              !embedded
                ? `
                <td><strong>${obra?.nome || "N/A"}</strong></td>
            `
                : ""
            }

            <td>
                <span class="badge badge-${String(a.fase || "").toLowerCase()}">
                    ${a.fase}
                </span>
            </td>

            <td>${a.nome}</td>

            <td>${a.quantidade} ${a.unidade}</td>

            <td>
                ${estimativa ? `${estimativa.estimativa} kg` : "—"}
            </td>

            <td>
                <button class="btn btn-sm btn-outline"
                    onclick="AtividadesModule.viewEstimativa(${a.id})">
                    <i data-lucide="eye"></i>
                </button>

                <button class="btn btn-sm btn-danger"
                    onclick="AtividadesModule.delete(${a.id})">
                    <i data-lucide="trash-2"></i>
                </button>
            </td>
        </tr>
    `;
                         })
                         .join("")}
                    </tbody>
                </table>
            </div>
        `;
  },

  filter() {
    const search =
      document.getElementById("searchAtividade")?.value.toLowerCase() || "";

    const obraId = document.getElementById("filterObra")?.value;
    const fase = document.getElementById("filterFase")?.value;

    const filtered = DB.atividades.filter((a) => {
      const matchSearch = String(a.nome || "")
        .toLowerCase()
        .includes(search);

      const matchObra = !obraId || Number(a.obraId) === Number(obraId);

      const matchFase = !fase || a.fase === fase;

      return matchSearch && matchObra && matchFase;
    });

    document.getElementById("atividadesTable").innerHTML = this.renderTable(
      null,
      false,
      filtered,
    );

    lucide.createIcons();
  },

  openCreateModal(obraId = null) {
    const modal = document.getElementById("modal-container");

    const obrasOptions = DB.obras
      .map(
        (o) => `
            <option value="${o.id}"
                ${Number(o.id) === Number(obraId) ? "selected" : ""}>
                ${o.nome}
            </option>
        `,
      )
      .join("");

    modal.innerHTML = `
            <div class="modal-overlay open" id="atividadeModalOverlay">
                <div class="modal">
                    <div class="modal-header">
                        <h2>Nova Actividade</h2>
                        <button class="modal-close" onclick="AtividadesModule.closeModal()">
                            <i data-lucide="x"></i>
                        </button>
                    </div>

                    <form id="atividadeForm">
                        <div class="form-group">
                            <label>Obra *</label>
                            <select id="ativObra" required>
                                <option value="">Seleccione uma obra...</option>
                                ${obrasOptions}
                            </select>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Fase Construtiva *</label>
                                <select id="ativFase" required>
                                    <option value="">Seleccione...</option>
                                    <option value="Estrutura">Estrutura</option>
                                    <option value="Alvenaria">Alvenaria</option>
                                    <option value="Revestimento">Revestimento</option>
                                    <option value="Instalações">Instalações</option>
                                    <option value="Acabamentos">Acabamentos</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label>Actividade *</label>
                                <input type="text" id="ativNome"
                                    placeholder="Ex: Execução de paredes em bloco"
                                    required>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label>Quantidade *</label>
                                <input type="number" id="ativQty"
                                    placeholder="200" min="0.1" step="0.1" required>
                            </div>

                            <div class="form-group">
                                <label>Unidade *</label>
                                <select id="ativUnidade" required>
                                    <option value="m²">m²</option>
                                    <option value="m³">m³</option>
                                    <option value="kg">kg</option>
                                    <option value="metro linear">Metro linear</option>
                                    <option value="unidade">Unidade</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Data</label>
                            <input type="date" id="ativData"
                                value="${new Date().toISOString().split("T")[0]}">
                        </div>

                        <div class="form-group">
                            <label>Observações</label>
                            <textarea id="ativObs"
                                placeholder="Detalhes adicionais sobre a actividade..."></textarea>
                        </div>

                        <div class="btn-row">
                            <button type="button" class="btn btn-outline"
                                onclick="AtividadesModule.closeModal()">
                                Cancelar
                            </button>

                            <button type="submit" class="btn btn-primary" id="btnRegistarAtividade">
                                Registar e Calcular
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

    lucide.createIcons();

    document
      .getElementById("atividadeForm")
      .addEventListener("submit", (event) => this.createAtividade(event));

    document
      .getElementById("atividadeModalOverlay")
      .addEventListener("click", (event) => {
        if (event.target.id === "atividadeModalOverlay") {
          this.closeModal();
        }
      });
  },

  async createAtividade(event) {
    event.preventDefault();

    const obraId = Number(document.getElementById("ativObra").value);
    const fase = document.getElementById("ativFase").value;
    const nome = document.getElementById("ativNome").value.trim();
    const quantidade = Number(document.getElementById("ativQty").value);
    const unidade = document.getElementById("ativUnidade").value;
    const data = document.getElementById("ativData").value;
    const observacoes = document.getElementById("ativObs").value.trim();

    if (
      !obraId ||
      !fase ||
      !nome ||
      !Number.isFinite(quantidade) ||
      quantidade <= 0
    ) {
      showToast("Preencha correctamente os campos obrigatórios.", "error");
      return;
    }

    const botao = document.getElementById("btnRegistarAtividade");
    botao.disabled = true;
    botao.textContent = "A registar...";

    try {
      await API.createAtividade({
        obraId,
        fase,
        nome,
        quantidade,
        unidade,
        data,
        observacoes,
      });

      const [atividades, estimativas] = await Promise.all([
        API.getAtividades(),
        API.getEstimativas(),
      ]);

      DB.atividades = atividades;
      DB.estimativas = estimativas;

      this.closeModal();

      showToast(`Actividade "${nome}" registada com sucesso!`, "success");

      const estimativa = DB.estimativas.find(
        (e) =>
          Number(e.id) ===
          Number(
            DB.atividades.find(
              (a) =>
                Number(a.obraId) === obraId &&
                a.nome === nome &&
                Number(a.quantidade) === quantidade,
            )?.id,
          ),
      );

      await this.render();
    } catch (error) {
      console.error("Erro ao registar actividade:", error);
      showToast(error.message, "error");

      botao.disabled = false;
      botao.textContent = "Registar e Calcular";
    }
  },

  async viewEstimativa(id) {
    try {
        // Consultar estimativas actualizadas na API
        DB.estimativas = await API.getEstimativas();

        const estimativa = DB.estimativas.find(
            e => Number(e.id) === Number(id)
        );

        const ativ = DB.atividades.find(
            a => Number(a.id) === Number(id)
        );

        if (!ativ) {
            showToast('Actividade não encontrada.', 'error');
            return;
        }

        const obra = getObraById(ativ.obraId);

        const recomendacao = estimativa?.recomendacao || null;

        const modal = document.getElementById('modal-container');

        modal.innerHTML = `
            <div class="modal-overlay open" id="estimativaModalOverlay">
                <div class="modal">
                    <div class="modal-header">
                        <h2>Detalhe da Estimativa</h2>

                        <button class="modal-close"
                            onclick="AtividadesModule.closeModal()">
                            <i data-lucide="x"></i>
                        </button>
                    </div>

                    <div style="margin-bottom:16px">
                        <p><strong>Actividade:</strong> ${ativ.nome}</p>
                        <p><strong>Obra:</strong> ${obra?.nome || 'N/A'}</p>
                        <p><strong>Quantidade:</strong> ${ativ.quantidade} ${ativ.unidade}</p>
                        <p><strong>Data:</strong> ${ativ.data || '—'}</p>
                        <p><strong>Observações:</strong> ${ativ.observacoes || '—'}</p>
                    </div>

                    ${estimativa ? `
                        <div style="background:var(--bg-primary);padding:16px;border-radius:var(--radius-sm);margin-bottom:16px">
                            <h4 style="color:var(--accent);margin-bottom:8px">
                                Resultado da Estimativa
                            </h4>

                            <p style="font-size:1.2rem;font-weight:600">
                                ${estimativa.estimativa} kg
                            </p>

                            <p><strong>Grupo:</strong> ${estimativa.grupo}</p>

                            <p>
                                <strong>Coeficiente:</strong>
                                ${estimativa.coeficiente}
                                ${estimativa.unidadeCoeficiente || ''}
                            </p>

                            <p style="font-size:0.75rem;color:var(--text-muted)">
                                Fonte: ${estimativa.referencia || 'Não indicada'}
                            </p>
                        </div>

                        ${recomendacao ? `
                            <div style="border:1px solid var(--border);border-radius:var(--radius-sm);padding:16px">
                                <h4 style="margin-bottom:8px">
                                    <i data-lucide="recycle"></i>
                                    Recomendações de Gestão
                                </h4>

                                <p><strong>Segregação:</strong> ${recomendacao.segregacao}</p>
                                <p><strong>Acondicionamento:</strong> ${recomendacao.acondicionamento}</p>
                                <p><strong>Reutilização:</strong> ${recomendacao.reutilizacao}</p>
                                <p><strong>Destino:</strong> ${recomendacao.destino}</p>
                            </div>
                        ` : ''}
                    ` : `
                        <div class="empty-state">
                            <p>Não existe coeficiente associado a esta actividade.</p>
                        </div>
                    `}

                    <div class="btn-row">
                        <button class="btn btn-outline"
                            onclick="AtividadesModule.closeModal()">
                            Fechar
                        </button>
                    </div>
                </div>
            </div>
        `;

        lucide.createIcons();

        document.getElementById('estimativaModalOverlay')
            .addEventListener('click', event => {
                if (event.target.id === 'estimativaModalOverlay') {
                    this.closeModal();
                }
            });

    } catch (error) {
        console.error('Erro ao consultar estimativa:', error);
        showToast(error.message, 'error');
    }
},

  async delete(id) {
    if (!confirm("Tem certeza que deseja excluir esta actividade?")) return;

    try {
      await API.deleteAtividade(id);

      DB.atividades = await API.getAtividades();

      await this.render();

      showToast("Actividade removida com sucesso.", "success");
    } catch (error) {
      console.error("Erro ao eliminar actividade:", error);
      showToast(error.message, "error");
    }
  },

  closeModal() {
    const overlay = document.querySelector(".modal-overlay");

    if (overlay) overlay.classList.remove("open");

    setTimeout(() => {
      const container = document.getElementById("modal-container");

      if (container && !document.querySelector(".modal-overlay.open")) {
        container.innerHTML = "";
      }
    }, 300);
  },

  updateCounts() {
    const count = document.getElementById("atividadeCount");

    if (count) {
      count.textContent = DB.atividades.length;
    }
  },
};
