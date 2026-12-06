
const express = require('express');
const router = express.Router();
const db = require('../database');

const {
    obterDadosEstimativas,
    calcularEstimativa,
    getRecomendacao
} = require('../services/estimativas');

// Listar estimativas
router.get('/', async (req, res) => {
    try {
        const { obraId } = req.query;

        let resultado;

        if (obraId !== undefined) {
            const id = Number(obraId);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'ID da obra inválido.'
                });
            }

            resultado = await db.query(`
                SELECT
                    atividades.*,
                    obras.nome AS obra_nome
                FROM atividades
                INNER JOIN obras
                    ON obras.id = atividades.obra_id
                WHERE atividades.obra_id = $1
                ORDER BY atividades.data DESC, atividades.id DESC
            `, [id]);

        } else {
            resultado = await db.query(`
                SELECT
                    atividades.*,
                    obras.nome AS obra_nome
                FROM atividades
                INNER JOIN obras
                    ON obras.id = atividades.obra_id
                ORDER BY atividades.data DESC, atividades.id DESC
            `);
        }

        // Carregar coeficientes e recomendações uma única vez
        const {
            coeficientes,
            recomendacoes
        } = await obterDadosEstimativas();

        const estimativas = resultado.rows
            .map(atividade => {
                const estimativa = calcularEstimativa(
                    atividade.nome,
                    atividade.quantidade,
                    atividade.unidade,
                    coeficientes
                );

                if (!estimativa) {
                    return null;
                }

                return {
                    id: atividade.id,
                    obraId: atividade.obra_id,
                    obra: atividade.obra_nome,
                    atividade: atividade.nome,
                    fase: atividade.fase,
                    quantidade: atividade.quantidade,
                    unidade: atividade.unidade,
                    data: atividade.data,
                    observacoes: atividade.observacoes,
                    ...estimativa,
                    recomendacao: getRecomendacao(
                        estimativa.grupo,
                        recomendacoes
                    )
                };
            })
            .filter(Boolean);

        res.json({
            success: true,
            data: estimativas
        });

    } catch (error) {
        console.error('Erro nas estimativas:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao calcular estimativas.'
        });
    }
});

module.exports = router;
