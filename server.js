
require('dotenv').config();

const express = require('express');
const path = require('path');

const db = require('./server/database');

const obrasRoutes = require('./server/routes/obras');
const atividadesRoutes = require('./server/routes/atividades');
const estimativasRoutes = require('./server/routes/estimativas');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Verificar o estado da API e da base de dados
app.get('/api/status', async (req, res) => {
    try {
        await db.query('SELECT 1');

        res.json({
            success: true,
            message: 'RCC Digital Luanda API está activa',
            database: 'PostgreSQL',
            connected: true
        });
    } catch (error) {
        console.error('Erro na verificação da base de dados:', error);

        res.status(503).json({
            success: false,
            message: 'Não foi possível ligar à base de dados.',
            database: 'PostgreSQL',
            connected: false
        });
    }
});

// Servir o frontend
app.use(express.static(path.join(__dirname, 'app')));

// Rotas da API
app.use('/api/obras', obrasRoutes);
app.use('/api/atividades', atividadesRoutes);
app.use('/api/estimativas', estimativasRoutes);

// Página principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'index.html'));
});

// Tratamento de erros
app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        success: false,
        message: 'Ocorreu um erro interno no servidor.'
    });
});

// Executar localmente
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`RCC Digital Luanda disponível em http://localhost:${PORT}`);
    });
}

// Exportar aplicação para a Vercel
module.exports = app;
