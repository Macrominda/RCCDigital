
const express = require('express');
const router = express.Router();
const db = require('../database');

function validarId(id) {
    return Number.isInteger(id) && id > 0;
}

// Listar actividades
router.get('/', async (req, res) => {
    try {
        const { obraId } = req.query;

        let resultado;

        if (obraId !== undefined) {
            const id = Number(obraId);

            if (!validarId(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'ID da obra inválido.'
                });
            }

            resultado = await db.query(`
                SELECT * FROM atividades
                WHERE obra_id = $1
                ORDER BY data DESC, id DESC
            `, [id]);

        } else {
            resultado = await db.query(`
                SELECT * FROM atividades
                ORDER BY data DESC, id DESC
            `);
        }

        res.json({
            success: true,
            data: resultado.rows
        });

    } catch (error) {
        console.error('Erro ao consultar actividades:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao consultar actividades.'
        });
    }
});

// Consultar actividade
router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!validarId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID inválido.'
            });
        }

        const resultado = await db.query(`
            SELECT * FROM atividades
            WHERE id = $1
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Actividade não encontrada.'
            });
        }

        res.json({
            success: true,
            data: resultado.rows[0]
        });

    } catch (error) {
        console.error('Erro ao consultar actividade:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao consultar actividade.'
        });
    }
});

// Criar actividade
router.post('/', async (req, res) => {
    try {
        const {
            obraId, fase, nome,
            quantidade, unidade, data, observacoes
        } = req.body;

        if (
            !Number.isInteger(Number(obraId)) ||
            Number(obraId) <= 0 ||
            typeof fase !== 'string' || !fase.trim() ||
            typeof nome !== 'string' || !nome.trim() ||
            !Number.isFinite(Number(quantidade)) ||
            Number(quantidade) < 0 ||
            typeof unidade !== 'string' || !unidade.trim() ||
            typeof data !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(data)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Dados da actividade inválidos.'
            });
        }

        const obra = await db.query(`
            SELECT id FROM obras
            WHERE id = $1
        `, [Number(obraId)]);

        if (obra.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'A obra indicada não existe.'
            });
        }

        const resultado = await db.query(`
            INSERT INTO atividades (
                obra_id, fase, nome, quantidade,
                unidade, data, observacoes
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
        `, [
            Number(obraId),
            fase.trim(),
            nome.trim(),
            Number(quantidade),
            unidade.trim(),
            data,
            observacoes || null
        ]);

        res.status(201).json({
            success: true,
            message: 'Actividade criada com sucesso.',
            data: {
                id: Number(resultado.rows[0].id)
            }
        });

    } catch (error) {
        console.error('Erro ao criar actividade:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao criar actividade.'
        });
    }
});

// Actualizar actividade
router.put('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!validarId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID inválido.'
            });
        }

        const {
            obraId, fase, nome,
            quantidade, unidade, data, observacoes
        } = req.body;

        if (
            !Number.isInteger(Number(obraId)) ||
            Number(obraId) <= 0 ||
            typeof fase !== 'string' || !fase.trim() ||
            typeof nome !== 'string' || !nome.trim() ||
            !Number.isFinite(Number(quantidade)) ||
            Number(quantidade) < 0 ||
            typeof unidade !== 'string' || !unidade.trim() ||
            typeof data !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(data)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Dados da actividade inválidos.'
            });
        }

        const obra = await db.query(`
            SELECT id FROM obras
            WHERE id = $1
        `, [Number(obraId)]);

        if (obra.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'A obra indicada não existe.'
            });
        }

        const resultado = await db.query(`
            UPDATE atividades SET
                obra_id = $1,
                fase = $2,
                nome = $3,
                quantidade = $4,
                unidade = $5,
                data = $6,
                observacoes = $7
            WHERE id = $8
            RETURNING id
        `, [
            Number(obraId),
            fase.trim(),
            nome.trim(),
            Number(quantidade),
            unidade.trim(),
            data,
            observacoes || null,
            id
        ]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Actividade não encontrada.'
            });
        }

        res.json({
            success: true,
            message: 'Actividade actualizada com sucesso.'
        });

    } catch (error) {
        console.error('Erro ao actualizar actividade:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao actualizar actividade.'
        });
    }
});

// Eliminar actividade
router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!validarId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID inválido.'
            });
        }

        const resultado = await db.query(`
            DELETE FROM atividades
            WHERE id = $1
            RETURNING id
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Actividade não encontrada.'
            });
        }

        res.json({
            success: true,
            message: 'Actividade eliminada com sucesso.'
        });

    } catch (error) {
        console.error('Erro ao eliminar actividade:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao eliminar actividade.'
        });
    }
});

module.exports = router;
