
const db = require('../database');

async function obterDadosEstimativas() {
    const [coeficientes, recomendacoes] = await Promise.all([
        db.query(`
            SELECT *
            FROM coeficientes
            ORDER BY id ASC
        `),

        db.query(`
            SELECT *
            FROM recomendacoes
        `)
    ]);

    return {
        coeficientes: coeficientes.rows,
        recomendacoes: recomendacoes.rows
    };
}

function calcularEstimativa(
    atividade,
    quantidade,
    unidade,
    coeficientes
) {
    const nomeAtividade = atividade.toLowerCase();

    const coeficiente = coeficientes.find(item =>
        nomeAtividade.includes(item.atividade.toLowerCase())
    );

    if (!coeficiente) {
        return null;
    }

    let quantidadeCalculada = Number(quantidade);

    // Mantém a regra de conversão original
    if (
        unidade === 'm³' &&
        coeficiente.unidade.includes('m²')
    ) {
        quantidadeCalculada *= 2.5;
    }

    const estimativa =
        quantidadeCalculada * Number(coeficiente.coeficiente);

    return {
        grupo: coeficiente.grupo,
        coeficiente: Number(coeficiente.coeficiente),
        unidadeCoeficiente: coeficiente.unidade,
        estimativa: Math.round(estimativa * 10) / 10,
        unidade: 'kg',
        referencia: `${coeficiente.autor || 'Não indicado'} (${coeficiente.ano || 's.d.'})`
    };
}

function getRecomendacao(grupo, recomendacoes) {
    return (
        recomendacoes.find(item => item.grupo === grupo) ||
        recomendacoes.find(item => item.grupo === 'Outros') ||
        null
    );
}

module.exports = {
    obterDadosEstimativas,
    calcularEstimativa,
    getRecomendacao
};
