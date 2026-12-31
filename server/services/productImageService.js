const crypto = require('crypto');
const db = require('../config/database');

const URL_PREFIX = '/images/products/';

// Trust the file's own bytes rather than the type the browser claims.
const detectExtension = (buffer) => {
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
    if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'webp';
    return null;
};

// Photos live in the database because many hosts wipe local files on restart.
const productImageService = {
    async save(buffer) {
        const extension = Buffer.isBuffer(buffer) ? detectExtension(buffer) : null;
        if (!extension) {
            throw Object.assign(new Error('Photo must be a JPG, PNG or WebP image'), { statusCode: 400 });
        }

        const filename = `${crypto.randomUUID()}.${extension}`;
        await db.query('INSERT INTO product_images (filename, data) VALUES ($1, $2)', [filename, buffer]);
        return URL_PREFIX + filename;
    },

    async find(filename) {
        const result = await db.query('SELECT data FROM product_images WHERE filename = $1', [filename]);
        return result.rows[0]?.data;
    },

    async remove(imageUrl) {
        if (!imageUrl?.startsWith(URL_PREFIX)) return;
        await db.query('DELETE FROM product_images WHERE filename = $1', [imageUrl.slice(URL_PREFIX.length)]);
    }
};

module.exports = productImageService;
