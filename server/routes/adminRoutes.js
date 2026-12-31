const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authMiddleware } = require('../middleware/auth');
const adminProductController = require('../controllers/adminProductController');
const {
    adminLoginValidation,
    dispatchValidation,
    productIdValidation,
    productCreateValidation,
    productUpdateValidation
} = require('../middleware/validators');

const imageBody = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' });

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    message: { success: false, error: 'Too many failed logins. Try again in 15 minutes.' }
});

router.post('/login', loginLimiter, adminLoginValidation, adminController.login);

router.use(authMiddleware);

router.get('/orders', adminController.getOrders);
router.get('/orders/:orderId', adminController.getOrderDetails);
router.put('/orders/:orderId/dispatch', dispatchValidation, adminController.updateDispatch);
router.put('/orders/:orderId/status', adminController.updateStatus);
router.get('/stats', adminController.getStats);

router.get('/products', adminProductController.getAll);
router.post('/products', productCreateValidation, adminProductController.create);
router.patch('/products/:id', productIdValidation, productUpdateValidation, adminProductController.update);
router.put('/products/:id/image', productIdValidation, imageBody, adminProductController.uploadImage);
router.delete('/products/:id/image', productIdValidation, adminProductController.removeImage);

module.exports = router;
