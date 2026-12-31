require('dotenv').config();

// Render provides the site's public address under its own name.
process.env.APP_URL ||= process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000';

const app = require('./app');
const { setupDatabase } = require('./config/setup');
const adminModel = require('./models/adminModel');
const razorpayService = require('./services/razorpayService');

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await setupDatabase();
        await adminModel.ensureAdminExists();
        
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
            if (!razorpayService.isConfigured()) {
                console.warn('Razorpay keys are missing: checkout will not work until they are set in .env');
            }
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();
