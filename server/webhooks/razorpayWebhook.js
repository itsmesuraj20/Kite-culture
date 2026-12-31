const razorpayService = require('../services/razorpayService');
const orderModel = require('../models/orderModel');
const whatsappService = require('../services/whatsappService');
const { asyncHandler } = require('../middleware/errorHandler');

const razorpayWebhook = asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    // The signature covers the exact bytes Razorpay sent.
    const body = req.rawBody;

    const isValid = razorpayService.verifyWebhookSignature(body, signature);

    if (!isValid) {
        console.error('Invalid webhook signature');
        return res.status(400).json({ error: 'Invalid signature' });
    }

    const event = req.body.event;
    const payload = req.body.payload;

    switch (event) {
        case 'payment.captured':
        case 'order.paid': {
            const payment = payload.payment.entity;
            const { order, changed } = await orderModel.updatePaymentSuccess(payment.order_id, payment.id);

            if (changed) {
                whatsappService.sendPaymentConfirmation(order).catch(console.error);
            }
            break;
        }

        case 'payment.failed': {
            await orderModel.updatePaymentFailed(payload.payment.entity.order_id);
            break;
        }
    }

    res.json({ status: 'ok' });
});

module.exports = razorpayWebhook;
