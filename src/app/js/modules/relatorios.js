// ─── Relatórios Module ──────────────────────────────────────
const RelatoriosModule = {
  currentReport: null,

  render() {
    const container = document.getElementById("main-content");

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Relatórios</h1>
          <p class="subtitle">Gere relatórios técnicos completos das obras</p>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px">
        <div class="card">
          <h3 style="margin-bottom:8px"><i data-lucide="file-text"></i> Relatório Geral da Obra</h3>
          <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:12px">
            Relatório completo com todas as actividades, estimativas e recomendações de gestão.
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <select id="relatorioObraSelect" style="padding:8px 14px;border-radius:var(--radius-sm);background:var(--bg-primary);border:1px solid var(--border);color:var(--text-primary);flex:1;min-width:150px">
              <option value="">Seleccione uma obra...</option>
              ${DB.obras.map((o) => `<option value="${o.id}">${o.nome}</option>`).join("")}
            </select>
            <button class="btn btn-primary" onclick="RelatoriosModule.generateReport()">
              <i data-lucide="file-text"></i> Gerar
            </button>
          </div>
        </div>

        <div class="card">
          <h3 style="margin-bottom:8px"><i data-lucide="calculator"></i> Relatório de Estimativas</h3>
          <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:12px">
            Detalhamento das estimativas de resíduos por grupo e actividade.
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" onclick="RelatoriosModule.generateEstimativaReport()">
              <i data-lucide="calculator"></i> Gerar
            </button>
            <button class="btn btn-outline" onclick="RelatoriosModule.generateFullReport()">
              <i data-lucide="file-archive"></i> Relatório Completo
            </button>
          </div>
        </div>
      </div>

      <div id="relatorioPreview" class="relatorio-preview" style="display:none"></div>
    `;

    lucide.createIcons();
  },

  generateReport() {
    const obraId = Number(
      document.getElementById("relatorioObraSelect")?.value,
    );

    if (!obraId) {
      showToast("Seleccione uma obra para gerar o relatório.", "error");
      return;
    }

    this.generate(obraId);
  },

  generate(obraId) {
    const obra = getObraById(obraId);

    if (!obra) {
      showToast("Obra não encontrada.", "error");
      return;
    }

    const atividades = getAtividadesByObra(obraId);
    const estimativas = DB.estimativas.filter(
      (e) => Number(e.obraId) === Number(obra.id),
    );

    const totalResiduos = estimativas.reduce(
      (sum, e) => sum + Number(e.estimativa || 0),
      0,
    );

    const grupos = GestaoModule.aggregateByGroup(estimativas);

    this.currentReport = {
      type: "obra",
      title: `Relatório Técnico - ${obra.nome}`,
      generatedAt: new Date(),
      obra,
      atividades,
      estimativas,
      grupos,
      totalResiduos,
    };

    const preview = document.getElementById("relatorioPreview");

    if (!preview) return;

    preview.style.display = "block";

    preview.innerHTML = `
      <div class="relatorio-header">
        <h3><i data-lucide="file-text"></i> RELATÓRIO TÉCNICO</h3>

        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-size:1.1rem;font-weight:600">${obra.nome}</div>
            <div style="color:var(--text-secondary)">${obra.localizacao || "—"}</div>
          </div>

          <div class="relatorio-meta">
            <span>${new Date().toLocaleDateString("pt-PT")}</span>
            <span>${obra.pisos || "—"} pisos</span>
            <span>${obra.area || "—"} m²</span>
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:20px">
        <div class="card">
          <div>Actividades</div>
          <strong>${atividades.length}</strong>
        </div>

        <div class="card">
          <div>Resíduos Estimados</div>
          <strong>${Math.round(totalResiduos)} kg</strong>
        </div>

        <div class="card">
          <div>Grupos</div>
          <strong>${Object.keys(grupos).length}</strong>
        </div>
      </div>

      <h4>Actividades Registadas</h4>

      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Actividade</th>
            <th>Fase</th>
            <th>Quantidade</th>
            <th>Estimativa</th>
          </tr>
        </thead>

        <tbody>
          ${atividades
            .map((a) => {
              const est = estimativas.find(
                (e) => Number(e.id) === Number(a.id),
              );

              return `
              <tr>
                <td>${a.data || "—"}</td>
                <td>${a.nome || a.atividade || "—"}</td>
                <td>${a.fase || "—"}</td>
                <td>${a.quantidade ?? "—"} ${a.unidade || ""}</td>
                <td>${est ? `${Math.round(Number(est.estimativa))} kg` : "—"}</td>
              </tr>
            `;
            })
            .join("")}

          <tr class="total-row">
            <td colspan="4" style="text-align:right;font-weight:600">
              TOTAL
            </td>
            <td style="font-weight:600">
              ${Math.round(totalResiduos)} kg
            </td>
          </tr>
        </tbody>
      </table>

      <h4 style="margin:16px 0 8px">Gestão de Resíduos</h4>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        ${
          Object.entries(grupos)
            .map(([grupo, data]) => {
              const rec = data.recomendacao;

              return `
            <div class="card" style="border-left:3px solid ${GestaoModule.getColor(grupo)}">
              <div style="display:flex;justify-content:space-between">
                <strong>${grupo}</strong>
                <strong>${Math.round(data.total)} kg</strong>
              </div>

              <p><strong>Segregação:</strong> ${rec?.segregacao || "N/A"}</p>
              <p><strong>Acondicionamento:</strong> ${rec?.acondicionamento || "N/A"}</p>
              <p><strong>Reutilização:</strong> ${rec?.reutilizacao || "N/A"}</p>
              <p><strong>Destino:</strong> ${rec?.destino || "N/A"}</p>
            </div>
          `;
            })
            .join("") || "<p>Sem estimativas para esta obra.</p>"
        }
      </div>

      <div class="report-actions" style="margin-top:16px;display:flex;gap:12px;justify-content:flex-end;border-top:1px solid var(--border);padding-top:16px">
        <button class="btn btn-primary" onclick="RelatoriosModule.exportPDF()">
          <i data-lucide="file-pdf"></i> Exportar PDF
        </button>
        <button class="btn btn-outline" onclick="RelatoriosModule.exportExcel()">
          <i data-lucide="file-spreadsheet"></i> Exportar Excel
        </button>
      </div>
    `;

    lucide.createIcons();

    showToast(
      `Relatório da obra "${obra.nome}" gerado com sucesso!`,
      "success",
    );
  },

  generateEstimativaReport() {
    const estimativas = DB.estimativas || [];

    const total = estimativas.reduce(
      (sum, e) => sum + Number(e.estimativa || 0),
      0,
    );

    const grupos = GestaoModule.aggregateByGroup(estimativas);

    this.currentReport = {
      type: "estimativas",
      title: "Relatório Geral de Estimativas",
      generatedAt: new Date(),
      estimativas,
      grupos,
      totalResiduos: total,
    };

    const preview = document.getElementById("relatorioPreview");

    if (!preview) return;

    preview.style.display = "block";

    preview.innerHTML = `
      <div class="relatorio-header">
        <h3><i data-lucide="calculator"></i> RELATÓRIO DE ESTIMATIVAS</h3>

        <div class="relatorio-meta">
          <span>Data: ${new Date().toLocaleDateString("pt-PT")}</span>
          <span>${estimativas.length} registos</span>
          <span>${Math.round(total)} kg no total</span>
        </div>
      </div>

      <h4>Resumo por Grupo</h4>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:20px">
        ${Object.entries(grupos)
          .map(
            ([grupo, data]) => `
          <div class="card" style="text-align:center">
            <strong>${grupo}</strong>

            <div style="font-size:1.2rem;font-weight:600;color:${GestaoModule.getColor(grupo)}">
              ${Math.round(data.total)} kg
            </div>

            <small>${data.atividades} actividades</small>
          </div>
        `,
          )
          .join("")}
      </div>

      <table>
        <thead>
          <tr>
            <th>Obra</th>
            <th>Actividade</th>
            <th>Fase</th>
            <th>Grupo</th>
            <th>Estimativa</th>
          </tr>
        </thead>

        <tbody>
          ${estimativas
            .map(
              (e) => `
            <tr>
              <td>${e.obra || "—"}</td>
              <td>${e.atividade || "—"}</td>
              <td>${e.fase || "—"}</td>
              <td>${e.grupo || "—"}</td>
              <td>
                <strong>${Math.round(Number(e.estimativa || 0))} kg</strong>
              </td>
            </tr>
          `,
            )
            .join("")}

          <tr class="total-row">
            <td colspan="4" style="text-align:right;font-weight:600">
              TOTAL GERAL
            </td>
            <td style="font-weight:600">
              ${Math.round(total)} kg
            </td>
          </tr>
        </tbody>
      </table>

      <div class="report-actions" style="margin-top:16px;display:flex;justify-content:flex-end">
        <button class="btn btn-primary" onclick="RelatoriosModule.exportPDF()">
          <i data-lucide="file-pdf"></i> Exportar PDF
        </button>
        <button class="btn btn-outline" onclick="RelatoriosModule.exportExcel()">
          <i data-lucide="file-spreadsheet"></i> Exportar Excel
        </button>
      </div>
    `;

    lucide.createIcons();
    showToast("Relatório de estimativas gerado!", "success");
  },

  generateFullReport() {
    const preview = document.getElementById("relatorioPreview");

    if (!preview) return;

    const obrasReport = DB.obras.map((obra) => {
      const atividades = getAtividadesByObra(obra.id);
      const estimativas = DB.estimativas.filter(
        (e) => Number(e.obraId) === Number(obra.id),
      );
      const total = estimativas.reduce(
        (sum, e) => sum + Number(e.estimativa || 0),
        0,
      );

      return {
        obra,
        atividades,
        estimativas,
        total,
        grupos: GestaoModule.aggregateByGroup(estimativas),
      };
    });

    this.currentReport = {
      type: "completo",
      title: "Relatório Completo - Todas as Obras",
      generatedAt: new Date(),
      obras: obrasReport,
      estimativas: DB.estimativas || [],
      totalResiduos: (DB.estimativas || []).reduce(
        (sum, e) => sum + Number(e.estimativa || 0),
        0,
      ),
    };

    let html = `
      <div class="relatorio-header">
        <h3><i data-lucide="file-archive"></i> RELATÓRIO COMPLETO — TODAS AS OBRAS</h3>

        <div class="relatorio-meta">
          <span>Data: ${new Date().toLocaleDateString("pt-PT")}</span>
          <span>${DB.obras.length} obras</span>
          <span>${DB.atividades.length} actividades</span>
        </div>
      </div>
    `;

    for (const obra of DB.obras) {
      const atividades = getAtividadesByObra(obra.id);

      const estimativas = DB.estimativas.filter(
        (e) => Number(e.obraId) === Number(obra.id),
      );

      const total = estimativas.reduce(
        (sum, e) => sum + Number(e.estimativa || 0),
        0,
      );

      const grupos = GestaoModule.aggregateByGroup(estimativas);

      html += `
        <section class="full-report-section" style="margin-bottom:24px;border:1px solid var(--border);border-radius:var(--radius-sm);padding:16px">
          <h4>${obra.nome}</h4>

          <p>
            Localização: ${obra.localizacao || "—"} |
            Área: ${obra.area || "—"} m² |
            Total estimado: ${Math.round(total)} kg
          </p>

          <p>${atividades.length} actividades registadas</p>

          <table>
            <thead>
              <tr>
                <th>Grupo</th>
                <th>Quantidade estimada</th>
                <th>Actividades</th>
                <th>Reutilização</th>
                <th>Destino</th>
              </tr>
            </thead>

            <tbody>
              ${
                Object.entries(grupos)
                  .map(
                    ([grupo, data]) => `
                <tr>
                  <td>${grupo}</td>
                  <td>${Math.round(data.total)} kg</td>
                  <td>${data.atividades}</td>
                  <td>${data.recomendacao?.reutilizacao || "N/A"}</td>
                  <td>${data.recomendacao?.destino || "N/A"}</td>
                </tr>
              `,
                  )
                  .join("") ||
                '<tr><td colspan="5">Sem estimativas registadas.</td></tr>'
              }
            </tbody>
          </table>
        </section>
      `;
    }

    html += `
      <div class="report-actions" style="margin-top:16px;display:flex;justify-content:flex-end">
        <button class="btn btn-primary" onclick="RelatoriosModule.exportPDF()">
          <i data-lucide="file-pdf"></i> Exportar PDF
        </button>
        <button class="btn btn-outline" onclick="RelatoriosModule.exportExcel()">
          <i data-lucide="file-spreadsheet"></i> Exportar Excel
        </button>
      </div>
    `;

    preview.style.display = "block";
    preview.innerHTML = html;

    lucide.createIcons();
    showToast("Relatório completo gerado!", "success");
  },

  getExportRows() {
    const r = this.currentReport;

    if (!r) return [];

    return (r.estimativas || []).map((e) => [
      e.obra || r.obra?.nome || "—",
      e.data || "—",
      e.atividade || "—",
      e.fase || "—",
      e.grupo || "Outros",
      Number(e.quantidade || 0),
      e.unidade || "",
      Number(e.estimativa || 0),
      e.referencia || "—",
    ]);
  },

  async exportPDF() {
    const r = this.currentReport;

    if (!r) {
      return showToast("Gere um relatório antes de exportar.", "error");
    }

    try {
      showToast("A gerar o PDF...", "info");

      // Verificar se jsPDF está carregado
      if (!window.jspdf || !window.jspdf.jsPDF) {
        throw new Error("A biblioteca jsPDF não foi carregada.");
      }

      const { jsPDF } = window.jspdf;

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      // Verificar se AutoTable está disponível
      if (typeof doc.autoTable !== "function") {
        throw new Error(
          "O plugin AutoTable não foi carregado. Verifique o CDN no index.html.",
        );
      }

      const blue = [31, 78, 121];
      const rows = this.getExportRows();

      // Cabeçalho
      doc.setFillColor(...blue);
      doc.rect(0, 0, 297, 32, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("RCC DIGITAL LUANDA", 14, 14);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(r.title, 14, 24);

      // Resumo
      doc.setTextColor(35, 45, 55);

      doc.autoTable({
        startY: 40,
        head: [["Indicador", "Valor"]],
        body: [
          ["Data de emissão", r.generatedAt.toLocaleString("pt-PT")],
          [
            "Obras abrangidas",
            r.type === "completo"
              ? (r.obras || []).length
              : r.obra?.nome || "Todas as obras",
          ],
          ["Registos de estimativa", rows.length],
          [
            "Total estimado",
            `${Number(r.totalResiduos || 0).toLocaleString("pt-PT")} kg`,
          ],
        ],
        theme: "grid",
        headStyles: { fillColor: blue },
        styles: {
          fontSize: 9,
          cellPadding: 3,
        },
        margin: { left: 14, right: 14 },
      });

      // Detalhamento
      if (r.type === "completo") {
        for (const item of r.obras || []) {
          doc.autoTable({
            startY: doc.lastAutoTable.finalY + 8,
            head: [
              [
                item.obra.nome || "Obra",
                "Estimativa (kg)",
                "Actividades",
                "Destino",
              ],
            ],
            body: Object.entries(item.grupos || {}).map(([name, g]) => [
              name,
              Number(g.total || 0).toLocaleString("pt-PT"),
              g.atividades || 0,
              g.recomendacao?.destino || "N/A",
            ]),
            theme: "striped",
            headStyles: { fillColor: blue },
            styles: {
              fontSize: 8,
              cellPadding: 2,
            },
            margin: { left: 14, right: 14 },
          });
        }
      } else {
        doc.autoTable({
          startY: doc.lastAutoTable.finalY + 8,
          head: [
            [
              "Obra",
              "Data",
              "Actividade",
              "Fase",
              "Grupo",
              "Quantidade",
              "Estimativa (kg)",
            ],
          ],
          body: rows.map((row) => [
            row[0],
            row[1],
            row[2],
            row[3],
            row[4],
            `${row[5]} ${row[6]}`,
            Number(row[7]).toLocaleString("pt-PT"),
          ]),
          foot: [
            [
              "",
              "",
              "",
              "",
              "",
              "TOTAL",
              Number(r.totalResiduos || 0).toLocaleString("pt-PT"),
            ],
          ],
          theme: "striped",
          headStyles: { fillColor: blue },
          footStyles: {
            fillColor: [217, 234, 247],
            textColor: [20, 45, 65],
          },
          styles: {
            fontSize: 7.5,
            cellPadding: 2,
            overflow: "linebreak",
          },
          margin: { left: 14, right: 14 },
        });
      }

      // Rodapé
      const pages = doc.internal.getNumberOfPages();

      for (let i = 1; i <= pages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 110, 120);

        doc.text(
          "RCC Digital Luanda | Relatório de Gestão de Resíduos",
          14,
          202,
        );

        doc.text(`${i}/${pages}`, 283, 202, {
          align: "right",
        });
      }

      // Descarregar PDF
      doc.save(`RCC-Relatorio-${new Date().toISOString().slice(0, 10)}.pdf`);

      showToast("PDF gerado e descarregado com sucesso!", "success");
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      showToast(error.message || "Erro ao gerar PDF.", "error");
    }
  },

  async exportExcel() {
    const r = this.currentReport;

    if (!r) {
      return showToast("Gere um relatório antes de exportar.", "error");
    }

    try {
      showToast("A gerar o Excel...", "info");

      await this.loadLibrary(
        "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js",
        "ExcelJS",
      );

      const wb = new ExcelJS.Workbook();

      wb.creator = "RCC Digital Luanda";
      wb.subject = "Relatório de gestão de resíduos";
      wb.title = r.title;
      wb.created = new Date();

      const navy = "1F4E79";
      const pale = "F1F6FA";
      const white = "FFFFFF";
      const line = "D8E1E8";

      const border = {
        top: {
          style: "thin",
          color: { argb: line },
        },
        bottom: {
          style: "thin",
          color: { argb: line },
        },
        left: {
          style: "thin",
          color: { argb: line },
        },
        right: {
          style: "thin",
          color: { argb: line },
        },
      };

      const setupSheet = (ws, title, cols) => {
        ws.views = [
          {
            showGridLines: false,
            state: "frozen",
            ySplit: 5,
          },
        ];

        ws.mergeCells(1, 1, 1, cols);

        ws.getCell(1, 1).value = "RCC DIGITAL LUANDA";

        ws.getCell(1, 1).font = {
          name: "Aptos Display",
          size: 18,
          bold: true,
          color: { argb: white },
        };

        ws.getCell(1, 1).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: navy },
        };

        ws.getRow(1).height = 34;

        ws.mergeCells(2, 1, 2, cols);
        ws.getCell(2, 1).value = title;

        ws.getCell(2, 1).font = {
          name: "Aptos",
          size: 12,
          bold: true,
          color: { argb: navy },
        };

        ws.mergeCells(3, 1, 3, cols);

        ws.getCell(3, 1).value =
          `Gerado em ${r.generatedAt.toLocaleString("pt-PT")}`;

        ws.getCell(3, 1).font = {
          italic: true,
          color: { argb: "64748B" },
          size: 9,
        };

        ws.getRow(5).height = 25;
      };

      const header = (row) =>
        row.eachCell((c) => {
          c.font = {
            bold: true,
            color: { argb: white },
            size: 10,
          };

          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: navy },
          };

          c.alignment = {
            horizontal: "center",
            vertical: "middle",
            wrapText: true,
          };

          c.border = border;
        });

      const body = (ws) =>
        ws.eachRow((row, n) => {
          if (n <= 5) return;

          row.height = 22;

          row.eachCell((c) => {
            c.font = {
              name: "Aptos",
              size: 10,
              color: { argb: "263442" },
            };

            c.alignment = {
              vertical: "middle",
              wrapText: true,
            };

            c.border = border;

            if (n % 2 === 0) {
              c.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: pale },
              };
            }
          });
        });

      // ─── Folha 1: Resumo ─────────────────────────────

      const resumo = wb.addWorksheet("Resumo", {
        properties: { tabColor: navy },
      });

      setupSheet(resumo, r.title, 4);

      resumo.addRow([]);
      resumo.addRow(["Indicador", "Valor", "Unidade", "Observações"]);

      header(resumo.getRow(5));

      resumo.addRows([
        ["Relatório", r.title, "", ""],
        [
          "Obras abrangidas",
          r.type === "completo"
            ? (r.obras || []).length
            : r.obra?.nome || DB.obras.length,
          "obras",
          "",
        ],
        [
          "Registos de estimativa",
          (r.estimativas || []).length,
          "registos",
          "",
        ],
        ["Total de resíduos", Number(r.totalResiduos || 0), "kg", ""],
      ]);

      resumo.columns = [
        { width: 30 },
        { width: 38 },
        { width: 18 },
        { width: 40 },
      ];

      body(resumo);

      // ─── Folha 2: Estimativas ────────────────────────

      const detalhe = wb.addWorksheet("Estimativas", {
        properties: { tabColor: "2E8B57" },
      });

      setupSheet(detalhe, "Detalhe das estimativas", 9);

      detalhe.addRow([]);

      detalhe.addRow([
        "Obra",
        "Data",
        "Actividade",
        "Fase",
        "Grupo",
        "Quantidade",
        "Unidade",
        "Estimativa (kg)",
        "Referência",
      ]);

      header(detalhe.getRow(5));

      detalhe.addRows(this.getExportRows());

      detalhe.columns = [
        { width: 28 },
        { width: 15 },
        { width: 38 },
        { width: 22 },
        { width: 20 },
        { width: 16 },
        { width: 13 },
        { width: 20 },
        { width: 28 },
      ];

      detalhe.autoFilter = "A5:I5";

      body(detalhe);

      detalhe.getColumn(6).numFmt = "#,##0.00";
      detalhe.getColumn(8).numFmt = '#,##0.0 "kg"';

      const totalRow = detalhe.addRow([
        "",
        "",
        "",
        "",
        "",
        "",
        "TOTAL",
        Number(r.totalResiduos || 0),
      ]);

      totalRow.font = {
        bold: true,
        color: { argb: navy },
      };

      totalRow.eachCell((c) => {
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "D9EAF7" },
        };

        c.border = border;
      });

      // ─── Folha 3: Gestão de Resíduos ─────────────────

      const gestao = wb.addWorksheet("Gestão de Resíduos", {
        properties: { tabColor: "D69E2E" },
      });

      setupSheet(gestao, "Resumo por grupo e recomendações", 6);

      gestao.addRow([]);

      gestao.addRow([
        "Obra",
        "Grupo",
        "Estimativa (kg)",
        "Actividades",
        "Reutilização",
        "Destino",
      ]);

      header(gestao.getRow(5));

      const addGroups = (name, groups) => {
        Object.entries(groups || {}).forEach(([group, g]) => {
          gestao.addRow([
            name,
            group,
            Number(g.total || 0),
            Number(g.atividades || 0),
            g.recomendacao?.reutilizacao || "N/A",
            g.recomendacao?.destino || "N/A",
          ]);
        });
      };

      if (r.type === "completo") {
        (r.obras || []).forEach((item) => {
          addGroups(item.obra.nome, item.grupos);
        });
      } else {
        addGroups(r.obra?.nome || "Todas as obras", r.grupos);
      }

      gestao.columns = [
        { width: 28 },
        { width: 22 },
        { width: 20 },
        { width: 16 },
        { width: 48 },
        { width: 48 },
      ];

      gestao.autoFilter = "A5:F5";

      body(gestao);

      gestao.getColumn(3).numFmt = '#,##0.0 "kg"';

      // ─── Configuração de impressão ───────────────────

      [resumo, detalhe, gestao].forEach((ws) => {
        ws.pageSetup = {
          orientation: "landscape",
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          paperSize: 9,
        };
      });

      // ─── Exportar ficheiro Excel ────────────────────

      const buffer = await wb.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");

      a.href = url;
      a.download = `RCC-Relatorio-${new Date().toISOString().slice(0, 10)}.xlsx`;

      document.body.appendChild(a);

      a.click();
      a.remove();

      URL.revokeObjectURL(url);

      showToast("Excel gerado e descarregado com sucesso!", "success");
    } catch (error) {
      console.error(error);
      showToast(error.message || "Erro ao gerar Excel.", "error");
    }
  },
};
