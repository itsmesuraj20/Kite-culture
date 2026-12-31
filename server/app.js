const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const razorpayWebhook = require('./webhooks/razorpayWebhook');
const { errorHandler } = require('./middleware/errorHandler');

const productController = require('./controllers/productController');

const app = express();

// One proxy sits in front of the app when hosted; needed for real visitor IPs.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet({
    // Razorpay opens bank pages in popups that report back to this window.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://checkout.razorpay.com"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://api.razorpay.com", "https://lumberjack.razorpay.com"],
            frameSrc: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"]
        }
    }
}));

app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? process.env.APP_URL : '*',
    credentials: true
}));

app.post('/api/webhooks/razorpay', express.json({
    verify: (req, res, buf) => { req.rawBody = buf; }
}), razorpayWebhook);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../public')));

app.get('/images/products/:filename', productController.getImage);

app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/checkout', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/checkout.html'));
});

app.get('/order-confirmation', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/order-confirmation.html'));
});

app.get('/admin/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin/login.html'));
});

app.get('/admin/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin/dashboard.html'));
});

app.get('/admin/products', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin/products.html'));
});

app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Not found' });
});

app.use(errorHandler);

module.exports = app;
