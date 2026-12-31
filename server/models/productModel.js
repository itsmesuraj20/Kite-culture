const db = require('../config/database');

// Request field -> column. Anything not listed here cannot be written.
const WRITABLE = {
    name: 'name',
    price: 'price',
    variant: 'variant',
    stock: 'stock',
    category: 'category',
    description: 'description',
    isActive: 'is_active',
    image: 'image'
};

const writableEntries = (fields) => Object.entries(WRITABLE)
    .filter(([key]) => fields[key] !== undefined)
    .map(([key, column]) => [column, fields[key]]);

const productModel = {
    async findAllForAdmin() {
        const result = await db.query('SELECT * FROM products ORDER BY category, name, variant');
        return result.rows;
    },

    async findByIdForAdmin(id) {
        const result = await db.query('SELECT * FROM products WHERE id = $1', [id]);
        return result.rows[0];
    },

    async create(fields) {
        const entries = writableEntries(fields);
        const result = await db.query(
            `INSERT INTO products (${entries.map(([column]) => column).join(', ')})
             VALUES (${entries.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
            entries.map(([, value]) => value)
        );
        return result.rows[0];
    },

    async update(id, fields) {
        const entries = writableEntries(fields);
        if (entries.length === 0) return this.findByIdForAdmin(id);

        const result = await db.query(
            `UPDATE products SET ${entries.map(([column], i) => `${column} = $${i + 2}`).join(', ')}
             WHERE id = $1 RETURNING *`,
            [id, ...entries.map(([, value]) => value)]
        );
        return result.rows[0];
    },

    async findAll(category = null) {
        let query = 'SELECT * FROM products WHERE is_active = true';
        const params = [];
        
        if (category) {
            query += ' AND category = $1';
            params.push(category);
        }
        
        query += ' ORDER BY category, name';
        const result = await db.query(query, params);
        return result.rows;
    },

    async findById(id) {
        const result = await db.query(
            'SELECT * FROM products WHERE id = $1 AND is_active = true',
            [id]
        );
        return result.rows[0];
    },

    async findByIds(ids) {
        const result = await db.query(
            'SELECT * FROM products WHERE id = ANY($1) AND is_active = true',
            [ids]
        );
        return result.rows;
    },

    async updateStock(id, quantity, client = db) {
        const result = await client.query(
            'UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING *',
            [quantity, id]
        );
        return result.rows[0];
    },

    async restoreStock(id, quantity, client = db) {
        const result = await client.query(
            'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING *',
            [quantity, id]
        );
        return result.rows[0];
    }
};

module.exports = productModel;
