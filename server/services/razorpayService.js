const Razorpay = require('razorpay');
const crypto = require('crypto');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Matches the sample values in .env.example as well as an empty key.
const isPlaceholder = (value) => !value || /placeholder|x{6,}|^your_/i.test(value);

const paymentError = (statusCode, message, hint) => {
    const text = process.env.NODE_ENV === 'production' ? message : `${message} ${hint}`;
    return Object.assign(new Error(text), { statusCode, expose: true });
};

const razorpayService = {
    isConfigured() {
        return !isPlaceholder(process.env.RAZORPAY_KEY_ID) && !isPlaceholder(process.env.RAZORPAY_KEY_SECRET);
    },

    async createOrder(amount, orderId, notes = {}) {
        if (!this.isConfigured()) {
            throw paymentError(
                503,
                'Online payment is not available right now.',
                'Add your Razorpay test keys to .env and restart the server.'
            );
        }

        const options = {
            amount: Math.round(amount * 100),
            currency: 'INR',
            receipt: orderId,
            notes: {
                order_id: orderId,
                ...notes
            }
        };

        try {
            return await razorpay.orders.create(options);
        } catch (error) {
            // The SDK rejects with a plain object, which has no message of its own.
            const reason = error.error?.description || error.message || 'Unknown error';
            console.error('Razorpay order creation failed:', error.statusCode, reason);
            throw paymentError(
                502,
                'We could not start the payment. Please try again.',
                `Razorpay said: ${reason}`
            );
        }
    },

    verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature) {
        const body = razorpayOrderId + '|' + razorpayPaymentId;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest('hex');
        
        return expectedSignature === razorpaySignature;
    },

    verifyWebhookSignature(body, signature) {
        // A sample secret is public, so anyone could forge a payment with it.
        if (process.env.NODE_ENV === 'production' && isPlaceholder(process.env.RAZORPAY_WEBHOOK_SECRET)) return false;

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(body)
            .digest('hex');
        
        return expectedSignature === signature;
    },

    async fetchPayment(paymentId) {
        return razorpay.payments.fetch(paymentId);
    },

    async fetchOrder(orderId) {
        return razorpay.orders.fetch(orderId);
    },

    getKeyId() {
        return process.env.RAZORPAY_KEY_ID;
    }
};

module.exports = razorpayService;
