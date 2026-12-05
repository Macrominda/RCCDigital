
const db = require('./database');

const migrationName = 'initial_data_migration';

function migrate() {
    const alreadyMigrated = db.prepare(`
        SELECT id FROM migration_history
        WHERE migration_name = ?
    `).get(migrationName);

    if (alreadyMigrated) {
        console.log('Os dados antigos já foram migrados.');
        return;
    }

    const transaction = db.transaction(() => {

        // 1. Migrar obras
        const insertObra = db.prepare(`
            INSERT INTO obras (
                id, nome, localizacao, municipio, tipo,
                area, pisos, data_inicio, data_fim_prevista,
                estado, created_at
            ) VALUES (
                @id, @nome, @localizacao, @municipio, @tipo,
                @area, @pisos, @dataInicio, @dataFimPrevista,
                @estado, @createdAt
            )
        `);

        // 2. Migrar materiais
        const insertMaterial = db.prepare(`
            INSERT INTO materiais (
                obra_id, nome, quantidade, unidade
            ) VALUES (?, ?, ?, ?)
        `);

        for (const obra of DB.obras) {
            insertObra.run({
                ...obra
            });

            for (const material of obra.materiais || []) {
                insertMaterial.run(
                    obra.id,
                    material.nome,
                    material.quantidade,
                    material.unidade
                );
            }
        }

        // 3. Migrar actividades
        const insertAtividade = db.prepare(`
            INSERT INTO atividades (
                id, obra_id, fase, nome,
                quantidade, unidade, data, observacoes
            ) VALUES (
                @id, @obraId, @fase, @nome,
                @quantidade, @unidade, @data, @observacoes
            )
        `);

        for (const atividade of DB.atividades) {
            insertAtividade.run(atividade);
        }

        // Registar migração concluída
        db.prepare(`
            INSERT INTO migration_history (migration_name)
            VALUES (?)
        `).run(migrationName);
    });

    transaction();

    console.log('Migração concluída com sucesso!');
}

try {
    migrate();
} catch (error) {
    console.error('Erro durante a migração:', error.message);
    process.exitCode = 1;
} finally {
    db.close();
}
