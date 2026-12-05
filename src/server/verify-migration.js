
const db = require('./database');

try {
    const tabelas = [
        { nome: 'obras', esperado: 3 },
        { nome: 'materiais', esperado: 18 },
        { nome: 'atividades', esperado: 4 },
        { nome: 'coeficientes', esperado: 6 },
        { nome: 'recomendacoes', esperado: 5 }
    ];

    console.log('\n===== VALIDAÇÃO DA MIGRAÇÃO =====\n');

    let sucesso = true;

    for (const tabela of tabelas) {
        const resultado = db.prepare(
            `SELECT COUNT(*) AS total FROM ${tabela.nome}`
        ).get();

        const correto = resultado.total === tabela.esperado;

        if (!correto) sucesso = false;

        console.log(
            `${correto ? 'OK' : 'ERRO'} | ${tabela.nome}: ${resultado.total}/${tabela.esperado}`
        );
    }

    const errosRelacionamentos = db.pragma('foreign_key_check');

    console.log('\n===== RELACIONAMENTOS =====');

    if (errosRelacionamentos.length === 0) {
        console.log('OK | Todas as relações estão válidas.');
    } else {
        sucesso = false;
        console.log('ERRO | Foram encontrados problemas nas relações.');
        console.table(errosRelacionamentos);
    }

    console.log('\nResultado:', sucesso
        ? 'MIGRAÇÃO VALIDADA!'
        : 'MIGRAÇÃO COM PROBLEMAS!'
    );

} catch (error) {
    console.error('Erro na validação:', error);
    process.exitCode = 1;
} finally {
    db.close();
}
