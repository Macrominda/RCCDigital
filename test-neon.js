require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

async function testConnection() {
    try {
        const result = await pool.query(`
            SELECT
                version() AS version,
                NOW() AS server_time
        `);

        console.log('Conexão com Neon estabelecida!');
        console.log('PostgreSQL:', result.rows[0].version);
        console.log('Hora do servidor:', result.rows[0].server_time);

    } catch (error) {
        console.error('Erro na conexão:', error.message);
    } finally {
        await pool.end();
    }
}

testConnection();