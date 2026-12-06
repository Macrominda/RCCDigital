require('dotenv').config();

const express = require('express');
const path = require('path');

const db = require('../src/server/database');

const obrasRoutes = require('../src/server/routes/obras');
const atividadesRoutes = require('../src/server/routes/atividades');
const estimativasRoutes = require('../src/server/routes/estimativas');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Frontend
const frontendPath = path.join(process.cwd(), 'src', 'app');

app.use(express.static(frontendPath));

// Estado da API e da base de dados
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
            connected: false
        });
    }
});

// Rotas
app.use('/api/obras', obrasRoutes);
app.use('/api/atividades', atividadesRoutes);
app.use('/api/estimativas', estimativasRoutes);

// Página principal
app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

module.exports = app;