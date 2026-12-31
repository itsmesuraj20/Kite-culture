const db = require('../config/database');
const crypto = require('crypto');

const orderModel = {
    generateOrderId() {
        const timestamp = Date.now().toString(36).toUpperCase();
        // Anyone holding an order ID can open that order, so it must not be guessable.
        const random = crypto.randomBytes(8).toString('hex').toUpperCase();
        return `KC${timestamp}${random}`;
    },

    async create(orderData, items, client = db) {
        const orderId = this.generateOrderId();
        
        const orderResult = await client.query(
            `INSERT INTO orders (order_id, customer_name, customer_mobile, customer_address, total_amount, status)
             VALUES ($1, $2, $3, $4, $5, 'INITIATED')
             RETURNING *`,
            [orderId, orderData.customerName, orderData.customerMobile, orderData.customerAddress, orderData.totalAmount]
        );
        
        const order = orderResult.rows[0];

        for (const item of items) {
            await client.query(
                `INSERT INTO order_items (order_id, product_id, product_name, product_variant, quantity, unit_price, total_price)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [order.id, item.productId, item.productName, item.productVariant, item.quantity, item.unitPrice, item.totalPrice]
            );
        }

        return order;
    },

    async findByOrderId(orderId) {
        const result = await db.query(
            'SELECT * FROM orders WHERE order_id = $1',
            [orderId]
        );
        return result.rows[0];
    },

    async findById(id) {
        const result = await db.query(
            'SELECT * FROM orders WHERE id = $1',
            [id]
        );
        return result.rows[0];
    },

    async findByRazorpayOrderId(razorpayOrderId) {
        const result = await db.query(
            'SELECT * FROM orders WHERE razorpay_order_id = $1',
            [razorpayOrderId]
        );
        return result.rows[0];
    },

    async getOrderItems(orderId) {
        const result = await db.query(
            'SELECT * FROM order_items WHERE order_id = $1',
            [orderId]
        );
        return result.rows;
    },

    async updateRazorpayOrderId(orderId, razorpayOrderId, client = db) {
        const result = await client.query(
            'UPDATE orders SET razorpay_order_id = $1 WHERE order_id = $2 RETURNING *',
            [razorpayOrderId, orderId]
        );
        return result.rows[0];
    },

    // Razorpay reports the same payment through the browser and through webhooks,
    // in any order and sometimes twice. Both functions below lock the order and
    // report whether they changed it, so stock moves and messages happen once.
    async updatePaymentSuccess(razorpayOrderId, paymentId, signature = null) {
        return this.withLockedOrder(razorpayOrderId, async (order, client) => {
            if (!['INITIATED', 'FAILED', 'CANCELLED'].includes(order.status)) {
                return { order, changed: false };
            }

            // A failed attempt put the items back on sale, so take them again. The
            // customer has paid, so stock may go below zero to show an oversale.
            if (order.status === 'FAILED') {
                await client.query(
                    `UPDATE products p SET stock = p.stock - i.quantity
                     FROM (SELECT product_id, SUM(quantity) AS quantity FROM order_items
                           WHERE order_id = $1 GROUP BY product_id) i
                     WHERE p.id = i.product_id`,
                    [order.id]
                );
            }

            const result = await client.query(
                `UPDATE orders
                 SET status = 'PAID', razorpay_payment_id = $1, razorpay_signature = $2
                 WHERE id = $3 RETURNING *`,
                [paymentId, signature, order.id]
            );
            return { order: result.rows[0], changed: true };
        });
    },

    async updatePaymentFailed(razorpayOrderId) {
        return this.withLockedOrder(razorpayOrderId, async (order, client) => {
            if (order.status !== 'INITIATED') return { order, changed: false };

            await client.query(
                `UPDATE products p SET stock = p.stock + i.quantity
                 FROM (SELECT product_id, SUM(quantity) AS quantity FROM order_items
                       WHERE order_id = $1 GROUP BY product_id) i
                 WHERE p.id = i.product_id`,
                [order.id]
            );
            const result = await client.query(
                `UPDATE orders SET status = 'FAILED' WHERE id = $1 RETURNING *`,
                [order.id]
            );
            return { order: result.rows[0], changed: true };
        });
    },

    async withLockedOrder(razorpayOrderId, fn) {
        const client = await db.getClient();
        try {
            await client.query('BEGIN');
            const { rows } = await client.query(
                'SELECT * FROM orders WHERE razorpay_order_id = $1 FOR UPDATE',
                [razorpayOrderId]
            );
            const result = rows[0] ? await fn(rows[0], client) : { order: null, changed: false };
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    },

    async updateStatus(orderId, status) {
        const result = await db.query(
            'UPDATE orders SET status = $1 WHERE order_id = $2 RETURNING *',
            [status, orderId]
        );
        return result.rows[0];
    },

    async updateDispatch(orderId, dispatchStatus, dispatchNotes) {
        const result = await db.query(
            `UPDATE orders SET dispatch_status = $1, dispatch_notes = $2, status = 'DISPATCHED'
             WHERE order_id = $3 RETURNING *`,
            [dispatchStatus, dispatchNotes, orderId]
        );
        return result.rows[0];
    },

    async findAll(status = null, limit = 50, offset = 0) {
        let query = 'SELECT * FROM orders';
        const params = [];
        
        if (status) {
            query += ' WHERE status = $1';
            params.push(status);
        }
        
        query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
        params.push(limit, offset);
        
        const result = await db.query(query, params);
        return result.rows;
    },

    async getOrderWithItems(orderId) {
        const order = await this.findByOrderId(orderId);
        if (!order) return null;
        
        const items = await this.getOrderItems(order.id);
        return { ...order, items };
    },

    async getStats() {
        const result = await db.query(`
            SELECT 
                status,
                COUNT(*) as count,
                COALESCE(SUM(total_amount), 0) as total_amount
            FROM orders
            GROUP BY status
        `);
        return result.rows;
    }
};

module.exports = orderModel;
