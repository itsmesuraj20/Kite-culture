const productModel = require('../models/productModel');
const productImageService = require('../services/productImageService');
const { asyncHandler } = require('../middleware/errorHandler');

const productController = {
    getImage: asyncHandler(async (req, res) => {
        const data = await productImageService.find(req.params.filename);
        if (!data) return res.status(404).json({ success: false, error: 'Photo not found' });

        // Every upload gets a new filename, so a photo never changes.
        res.set('Cache-Control', 'public, max-age=31536000, immutable');
        res.type(req.params.filename.split('.').pop()).send(data);
    }),

    getAll: asyncHandler(async (req, res) => {
        const { category } = req.query;
        const products = await productModel.findAll(category);
        
        res.json({
            success: true,
            data: products
        });
    }),

    getById: asyncHandler(async (req, res) => {
        const product = await productModel.findById(req.params.id);
        
        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found'
            });
        }

        res.json({
            success: true,
            data: product
        });
    })
};

module.exports = productController;
