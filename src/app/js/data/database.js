
// ─── Database ──────────────────────────────────────────────

const DB = {
    obras: [],
    atividades: [],
    materiais: [],
     estimativas: []
};

// Carregar dados reais da API
async function carregarDadosIniciais() {
    try {
        const [obras, atividades] = await Promise.all([
            API.getObras(),
            API.getAtividades()
        ]);

        DB.obras = obras;
        DB.atividades = atividades;

        return DB;

    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        throw error;
    }
}

// Consultar obra pelo ID
function getObraById(id) {
    return DB.obras.find(
        obra => Number(obra.id) === Number(id)
    );
}

// Consultar actividades de uma obra
function getAtividadesByObra(obraId) {
    return DB.atividades.filter(
        atividade => Number(atividade.obraId) === Number(obraId)
    );
}
