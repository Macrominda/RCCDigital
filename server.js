
require('dotenv').config();

const express = require('express');
const path = require('path');

const db = require('./src/server/database');

const obrasRoutes = require('./src/server/routes/obras');
const atividadesRoutes = require('./src/server/routes/atividades');
const estimativasRoutes = require('./src/server/routes/estimativas');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Estado da API e ligação ao PostgreSQL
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
        console.error('Erro PostgreSQL:', error);

        res.status(503).json({
            success: false,
            message: 'Erro na ligação à base de dados',
            database: 'PostgreSQL',
            connected: false
        });
    }
});

// Frontend
const frontendPath = path.join(__dirname, 'src', 'app');

app.use(express.static(frontendPath));

app.use('/api/obras', obrasRoutes);
app.use('/api/atividades', atividadesRoutes);
app.use('/api/estimativas', estimativasRoutes);

app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Erros
app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        success: false,
        message: 'Ocorreu um erro interno no servidor.'
    });
});

// Execução local
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`RCC Digital Luanda disponível em http://localhost:${PORT}`);
    });
}

module.exports = app;
