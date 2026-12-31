const fs = require('fs/promises');
const path = require('path');
const db = require('./database');

// Creates the tables on a new database and adds anything older ones lack.
async function setupDatabase() {
    const client = await db.getClient();
    try {
        await client.query('BEGIN');
        const { rows } = await client.query("SELECT to_regclass('public.products') AS products");
        if (!rows[0].products) {
            const schema = await fs.readFile(path.join(__dirname, '../../database/schema.sql'), 'utf8');
            await client.query(schema);
            console.log('Database tables created');
        }

        await client.query(`
            CREATE TABLE IF NOT EXISTS product_images (
                filename VARCHAR(100) PRIMARY KEY,
                data BYTEA NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { setupDatabase };
