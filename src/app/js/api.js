const API_URL = "http://localhost:3000/api";

const API = {
  async request(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Erro na comunicação com o servidor.");
    }

    return result.data;
  },

  // Obras
  async getObras() {
    const obras = await this.request("/obras");

    return obras.map((obra) => ({
      ...obra,
      dataInicio: obra.data_inicio,
      dataFimPrevista: obra.data_fim_prevista,
      createdAt: obra.created_at,
      materiais: obra.materiais || [],
    }));
  },

  async getObra(id) {
    const obra = await this.request(`/obras/${id}`);

    return {
      ...obra,
      dataInicio: obra.data_inicio,
      dataFimPrevista: obra.data_fim_prevista,
      createdAt: obra.created_at,
      materiais: obra.materiais || [],
    };
  },

  async createObra(obra) {
    return this.request("/obras", {
      method: "POST",
      body: JSON.stringify(obra),
    });
  },

  async updateObra(id, obra) {
    return this.request(`/obras/${id}`, {
      method: "PUT",
      body: JSON.stringify(obra),
    });
  },

  async deleteObra(id) {
    return this.request(`/obras/${id}`, {
      method: "DELETE",
    });
  },

  // Actividades
  async getAtividades(obraId = null) {
    const query = obraId ? `?obraId=${obraId}` : "";
    const atividades = await this.request(`/atividades${query}`);

    return atividades.map((atividade) => ({
      ...atividade,
      obraId: atividade.obra_id,
    }));
  },

  async createAtividade(atividade) {
    return this.request("/atividades", {
      method: "POST",
      body: JSON.stringify(atividade),
    });
  },

  async updateAtividade(id, atividade) {
    return this.request(`/atividades/${id}`, {
      method: "PUT",
      body: JSON.stringify(atividade),
    });
  },

  async deleteAtividade(id) {
    return this.request(`/atividades/${id}`, {
      method: "DELETE",
    });
  },

  // Estimativas
  async getEstimativas(obraId = null) {
    const query = obraId ? `?obraId=${obraId}` : "";
    return this.request(`/estimativas${query}`);
  },
};
