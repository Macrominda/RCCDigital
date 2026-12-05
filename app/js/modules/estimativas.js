
const EstimativasModule = {
    // Dados recebidos da API
    estimativas: [],

    // Instâncias dos gráficos
    pieChart: null,
    barChart: null,

    // ─── Renderizar página ──────────────────────────────────
    async render() {
        const container = document.getElementById('main-content');

        container.innerHTML = `
            <div class="loading-state">
                <p>A carregar estimativas...</p>
            </div>
        `;

        try {
            await this.carregarEstimativas();

            const allEstimativas = this.calculateAll();
            const totalResiduos = allEstimativas.reduce(
                (sum, item) => sum + Number(item.estimativa || 0),
                0
            );

            const grupos = this.groupByType(allEstimativas);

            container.innerHTML = `
                <div class="page-header">
                    <div>
                        <h1>Estimativas</h1>
                        <p class="subtitle">
                            Visão geral de todos os resíduos estimados
                        </p>
                    </div>

                    <div class="page-actions">
                        <button
                            class="btn btn-outline"
                            onclick="EstimativasModule.exportCSV()"
                        >
                            <i data-lucide="download"></i>
                            Exportar CSV
                        </button>
                    </div>
                </div>

                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="label">Total Estimado</div>
                        <div class="value">
                            ${this.formatNumber(totalResiduos)}
                            <span class="sub" style="font-size:0.8rem">kg</span>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="label">Atividades Analisadas</div>
                        <div class="value">${allEstimativas.length}</div>
                    </div>

                    <div class="stat-card">
                        <div class="label">Grupos de Resíduos</div>
                        <div class="value">${Object.keys(grupos).length}</div>
                    </div>

                    <div class="stat-card">
                        <div class="label">Principal Grupo</div>
                        <div class="value" style="font-size:1.2rem">
                            ${this.escapeHTML(this.getMainGroup(grupos))}
                        </div>
                    </div>
                </div>

                <div class="charts-grid">
                    <div class="chart-card">
                        <h3>Distribuição por Grupo</h3>
                        <div class="chart-wrapper">
                            <canvas id="estimativaPieChart"></canvas>
                        </div>
                    </div>

                    <div class="chart-card">
                        <h3>Resíduos por Obra</h3>
                        <div class="chart-wrapper">
                            <canvas id="estimativaBarChart"></canvas>
                        </div>
                    </div>
                </div>

                ${this.renderTable()}
            `;

            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }

            this.initCharts(grupos, allEstimativas);

        } catch (error) {
            console.error('Erro ao carregar estimativas:', error);

            container.innerHTML = `
                <div class="empty-state">
                    <div class="icon">
                        <i data-lucide="alert-circle"></i>
                    </div>
                    <h3>Não foi possível carregar as estimativas</h3>
                    <p>${this.escapeHTML(error.message)}</p>
                    <button
                        class="btn btn-primary"
                        onclick="EstimativasModule.render()"
                    >
                        Tentar novamente
                    </button>
                </div>
            `;

            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
        }
    },

    // ─── Consultar API ──────────────────────────────────────
    async carregarEstimativas() {
        const dados = await API.getEstimativas();

        this.estimativas = Array.isArray(dados) ? dados : [];

        return this.estimativas;
    },

    // Compatibilidade com o restante do módulo
    calculateAll() {
        return this.estimativas;
    },

    // ─── Agrupar por tipo de resíduo ────────────────────────
    groupByType(estimativas) {
        const groups = {};

        for (const item of estimativas) {
            const grupo = item.grupo || 'Outros';

            if (!groups[grupo]) {
                groups[grupo] = 0;
            }

            groups[grupo] += Number(item.estimativa || 0);
        }

        return groups;
    },

    // ─── Identificar grupo principal ────────────────────────
    getMainGroup(groups) {
        let max = 0;
        let main = '—';

        for (const [key, value] of Object.entries(groups)) {
            if (value > max) {
                max = value;
                main = key;
            }
        }

        return main;
    },

    // ─── Inicializar gráficos ───────────────────────────────
    initCharts(groups, estimativas) {
        const colors = {
            'Minerais': '#4ade80',
            'Madeira': '#fbbf24',
            'Metais': '#60a5fa',
            'Plásticos': '#f87171',
            'Outros': '#94a3b8'
        };

        // Destruir gráficos anteriores
        if (this.pieChart) {
            this.pieChart.destroy();
            this.pieChart = null;
        }

        if (this.barChart) {
            this.barChart.destroy();
            this.barChart = null;
        }

        // Gráfico de distribuição por grupo
        const pieCtx = document.getElementById('estimativaPieChart');

        if (pieCtx) {
            this.pieChart = new Chart(pieCtx, {
                type: 'doughnut',

                data: {
                    labels: Object.keys(groups),

                    datasets: [{
                        data: Object.values(groups),

                        backgroundColor: Object.keys(groups).map(
                            grupo => colors[grupo] || '#94a3b8'
                        ),

                        borderColor: 'var(--bg-primary)',
                        borderWidth: 3
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,

                    plugins: {
                        legend: {
                            position: 'bottom',

                            labels: {
                                color: 'var(--text-secondary)',
                                padding: 12,
                                usePointStyle: true,
                                pointStyle: 'circle'
                            }
                        }
                    }
                }
            });
        }

        // Agrupar resíduos por obra
        const obras = {};

        for (const item of estimativas) {
            const obraId = item.obraId;
            const nomeObra = item.obra || 'Obra sem identificação';

            if (!obras[obraId]) {
                obras[obraId] = {
                    nome: nomeObra,
                    total: 0
                };
            }

            obras[obraId].total += Number(item.estimativa || 0);
        }

        // Gráfico por obra
        const barCtx = document.getElementById('estimativaBarChart');

        if (barCtx) {
            this.barChart = new Chart(barCtx, {
                type: 'bar',

                data: {
                    labels: Object.values(obras).map(obra => obra.nome),

                    datasets: [{
                        label: 'Resíduos (kg)',

                        data: Object.values(obras).map(obra => obra.total),

                        backgroundColor: 'rgba(74, 222, 128, 0.6)',
                        borderColor: '#4ade80',
                        borderWidth: 2,
                        borderRadius: 6
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,

                    plugins: {
                        legend: {
                            display: false
                        }
                    },

                    scales: {
                        y: {
                            beginAtZero: true,

                            grid: {
                                color: 'var(--border)'
                            },

                            ticks: {
                                color: 'var(--text-muted)'
                            }
                        },

                        x: {
                            grid: {
                                display: false
                            },

                            ticks: {
                                color: 'var(--text-muted)',
                                maxRotation: 45
                            }
                        }
                    }
                }
            });
        }
    },

    // ─── Renderizar tabela ──────────────────────────────────
    renderTable(obraId = null, embedded = false) {
        let filtered = this.calculateAll();

        if (obraId !== null && obraId !== undefined) {
            filtered = filtered.filter(
                item => Number(item.obraId) === Number(obraId)
            );
        }

        if (filtered.length === 0) {
            return `
                <div class="empty-state">
                    <div class="icon">
                        <i data-lucide="calculator"></i>
                    </div>

                    <h3>Nenhuma estimativa disponível</h3>

                    <p>
                        Registe atividades com coeficientes disponíveis
                        para gerar estimativas de resíduos.
                    </p>
                </div>
            `;
        }

        const total = filtered.reduce(
            (sum, item) => sum + Number(item.estimativa || 0),
            0
        );

        return `
            <div class="table-container">
                <div class="table-header">
                    <h3>
                        ${embedded ? '' : 'Todas as Estimativas'}
                    </h3>

                    <span style="font-size:0.8rem;color:var(--text-muted)">
                        Total: ${this.formatNumber(total)} kg
                    </span>
                </div>

                <table>
                    <thead>
                        <tr>
                            ${!embedded ? '<th>Obra</th>' : ''}
                            <th>Atividade</th>
                            <th>Fase</th>
                            <th>Quantidade</th>
                            <th>Grupo</th>
                            <th>Estimativa</th>
                            <th>Coeficiente</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${filtered.map(item => `
                            <tr>
                                ${!embedded ? `
                                    <td>
                                        <strong>
                                            ${this.escapeHTML(item.obra || 'N/A')}
                                        </strong>
                                    </td>
                                ` : ''}

                                <td>${this.escapeHTML(item.atividade)}</td>

                                <td>
                                    <span class="badge badge-${this.slug(item.fase)}">
                                        ${this.escapeHTML(item.fase)}
                                    </span>
                                </td>

                                <td>
                                    ${this.formatNumber(item.quantidade)}
                                    ${this.escapeHTML(item.unidade)}
                                </td>

                                <td>
                                    <span class="badge badge-${this.slug(item.grupo)}">
                                        ${this.escapeHTML(item.grupo)}
                                    </span>
                                </td>

                                <td>
                                    <strong>
                                        ${this.formatNumber(item.estimativa)} kg
                                    </strong>
                                </td>

                                <td style="font-size:0.75rem;color:var(--text-muted)">
                                    ${this.formatNumber(item.coeficiente)}
                                    ${this.escapeHTML(item.unidadeCoeficiente || '')}
                                </td>
                            </tr>
                        `).join('')}

                        <tr class="total-row">
                            <td
                                ${!embedded ? 'colspan="5"' : 'colspan="4"'}
                                style="text-align:right;font-weight:600"
                            >
                                TOTAL
                            </td>

                            <td style="font-weight:600">
                                ${this.formatNumber(total)} kg
                            </td>

                            <td></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    },

    // ─── Exportar CSV ───────────────────────────────────────
    exportCSV() {
        const estimativas = this.calculateAll();

        if (estimativas.length === 0) {
            showToast('Não há dados para exportar.', 'error');
            return;
        }

        const cabecalho = [
            'Obra',
            'Atividade',
            'Fase',
            'Quantidade',
            'Unidade',
            'Grupo',
            'Estimativa (kg)',
            'Coeficiente',
            'Unidade do coeficiente',
            'Referência'
        ];

        const linhas = estimativas.map(item => [
            item.obra,
            item.atividade,
            item.fase,
            item.quantidade,
            item.unidade,
            item.grupo,
            item.estimativa,
            item.coeficiente,
            item.unidadeCoeficiente,
            item.referencia
        ]);

        // Escapar valores para CSV
        const escaparCSV = valor => {
            const texto = String(valor ?? '');
            return `"${texto.replace(/"/g, '""')}"`;
        };

        const csv = [
            cabecalho.map(escaparCSV).join(';'),
            ...linhas.map(linha => linha.map(escaparCSV).join(';'))
        ].join('\n');

        // BOM para compatibilidade com Excel
        const blob = new Blob(
            ['\uFEFF' + csv],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `estimativas_${new Date()
            .toISOString()
            .split('T')[0]}.csv`;

        link.click();

        URL.revokeObjectURL(url);

        showToast('CSV exportado com sucesso!', 'success');
    },

    // ─── Formatação de números ──────────────────────────────
    formatNumber(value) {
        return Number(value || 0).toLocaleString('pt-PT', {
            maximumFractionDigits: 1
        });
    },

    // ─── Segurança na apresentação de dados ─────────────────
    escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[character]);
    },

    slug(value) {
        return String(value || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9-]/g, '-');
    }
};
