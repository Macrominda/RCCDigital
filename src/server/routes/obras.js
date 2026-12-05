
const express = require('express');
const router = express.Router();
const db = require('../database');

// Validar ID
function validarId(id) {
    return Number.isInteger(id) && id > 0;
}

// Listar todas as obras
router.get('/', async (req, res) => {
    try {
        const resultado = await db.query(`
            SELECT * FROM obras
            ORDER BY id DESC
        `);

        const obras = await Promise.all(
            resultado.rows.map(async (obra) => {
                const materiais = await db.query(`
                    SELECT id, nome, quantidade, unidade
                    FROM materiais
                    WHERE obra_id = $1
                `, [obra.id]);

                return {
                    ...obra,
                    materiais: materiais.rows
                };
            })
        );

        res.json({
            success: true,
            data: obras
        });

    } catch (error) {
        console.error('Erro ao consultar obras:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao consultar obras.'
        });
    }
});

// Consultar uma obra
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
            SELECT * FROM obras
            WHERE id = $1
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Obra não encontrada.'
            });
        }

        const obra = resultado.rows[0];

        const materiais = await db.query(`
            SELECT id, nome, quantidade, unidade
            FROM materiais
            WHERE obra_id = $1
        `, [id]);

        obra.materiais = materiais.rows;

        res.json({
            success: true,
            data: obra
        });

    } catch (error) {
        console.error('Erro ao consultar obra:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao consultar obra.'
        });
    }
});

// Criar obra
router.post('/', async (req, res) => {
    const {
        nome, localizacao, municipio, tipo,
        area, pisos, dataInicio, dataFimPrevista,
        estado, materiais = []
    } = req.body;

    if (
        !nome || !localizacao || !municipio ||
        !tipo || !estado ||
        !Number.isFinite(Number(area)) || Number(area) <= 0 ||
        !Number.isInteger(Number(pisos)) || Number(pisos) <= 0 ||
        !Array.isArray(materiais)
    ) {
        return res.status(400).json({
            success: false,
            message: 'Dados da obra inválidos ou incompletos.'
        });
    }

    for (const material of materiais) {
        if (
            typeof material.nome !== 'string' ||
            !material.nome.trim() ||
            !Number.isFinite(Number(material.quantidade)) ||
            Number(material.quantidade) < 0 ||
            typeof material.unidade !== 'string' ||
            !material.unidade.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Existe um material com dados inválidos.'
            });
        }
    }

    const client = await db.connect();

    try {
        await client.query('BEGIN');

        const resultado = await client.query(`
            INSERT INTO obras (
                nome, localizacao, municipio, tipo,
                area, pisos, data_inicio,
                data_fim_prevista, estado, created_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING id
        `, [
            nome.trim(),
            localizacao.trim(),
            municipio.trim(),
            tipo.trim(),
            Number(area),
            Number(pisos),
            dataInicio || null,
            dataFimPrevista || null,
            estado.trim(),
            new Date().toISOString().slice(0, 10)
        ]);

        const obraId = resultado.rows[0].id;

        for (const material of materiais) {
            await client.query(`
                INSERT INTO materiais (
                    obra_id, nome, quantidade, unidade
                )
                VALUES ($1, $2, $3, $4)
            `, [
                obraId,
                material.nome.trim(),
                Number(material.quantidade),
                material.unidade.trim()
            ]);
        }

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Obra criada com sucesso.',
            data: { id: Number(obraId) }
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Erro ao criar obra:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao criar obra.'
        });

    } finally {
        client.release();
    }
});

// Actualizar obra
router.put('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!validarId(id)) {
        return res.status(400).json({
            success: false,
            message: 'ID inválido.'
        });
    }

    const {
        nome, localizacao, municipio, tipo,
        area, pisos, dataInicio, dataFimPrevista,
        estado, materiais
    } = req.body;

    if (
        !nome || !localizacao || !municipio ||
        !tipo || !estado ||
        !Number.isFinite(Number(area)) || Number(area) <= 0 ||
        !Number.isInteger(Number(pisos)) || Number(pisos) <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: 'Dados da obra inválidos ou incompletos.'
        });
    }

    if (materiais !== undefined && !Array.isArray(materiais)) {
        return res.status(400).json({
            success: false,
            message: 'Materiais devem ser enviados como lista.'
        });
    }

    if (materiais?.some(material =>
        typeof material.nome !== 'string' ||
        !material.nome.trim() ||
        !Number.isFinite(Number(material.quantidade)) ||
        Number(material.quantidade) < 0 ||
        typeof material.unidade !== 'string' ||
        !material.unidade.trim()
    )) {
        return res.status(400).json({
            success: false,
            message: 'Existem materiais inválidos.'
        });
    }

    const client = await db.connect();

    try {
        await client.query('BEGIN');

        const resultado = await client.query(`
            UPDATE obras SET
                nome = $1,
                localizacao = $2,
                municipio = $3,
                tipo = $4,
                area = $5,
                pisos = $6,
                data_inicio = $7,
                data_fim_prevista = $8,
                estado = $9
            WHERE id = $10
            RETURNING id
        `, [
            nome.trim(),
            localizacao.trim(),
            municipio.trim(),
            tipo.trim(),
            Number(area),
            Number(pisos),
            dataInicio || null,
            dataFimPrevista || null,
            estado.trim(),
            id
        ]);

        if (resultado.rowCount === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Obra não encontrada.'
            });
        }

        if (materiais !== undefined) {
            await client.query(`
                DELETE FROM materiais
                WHERE obra_id = $1
            `, [id]);

            for (const material of materiais) {
                await client.query(`
                    INSERT INTO materiais (
                        obra_id, nome, quantidade, unidade
                    )
                    VALUES ($1, $2, $3, $4)
                `, [
                    id,
                    material.nome.trim(),
                    Number(material.quantidade),
                    material.unidade.trim()
                ]);
            }
        }

        await client.query('COMMIT');

        res.json({
            success: true,
            message: 'Obra actualizada com sucesso.'
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Erro ao actualizar obra:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao actualizar obra.'
        });

    } finally {
        client.release();
    }
});

// Eliminar obra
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
            DELETE FROM obras
            WHERE id = $1
            RETURNING id
        `, [id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Obra não encontrada.'
            });
        }

        res.json({
            success: true,
            message: 'Obra eliminada com sucesso.'
        });

    } catch (error) {
        console.error('Erro ao eliminar obra:', error);

        res.status(500).json({
            success: false,
            message: 'Erro ao eliminar obra.'
        });
    }
});

module.exports = router;
