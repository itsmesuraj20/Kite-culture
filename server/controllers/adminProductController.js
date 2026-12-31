const productModel = require('../models/productModel');
const productImageService = require('../services/productImageService');
const { asyncHandler } = require('../middleware/errorHandler');

const notFound = () => Object.assign(new Error('Product not found'), { statusCode: 404 });

const setImage = async (id, image) => {
    const existing = await productModel.findByIdForAdmin(id);
    if (!existing) throw notFound();

    const product = await productModel.update(id, { image });
    await productImageService.remove(existing.image);
    return product;
};

const adminProductController = {
    getAll: asyncHandler(async (req, res) => {
        res.json({ success: true, data: await productModel.findAllForAdmin() });
    }),

    create: asyncHandler(async (req, res) => {
        const product = await productModel.create(req.body);
        res.status(201).json({ success: true, data: product });
    }),

    update: asyncHandler(async (req, res) => {
        const product = await productModel.update(req.params.id, req.body);
        if (!product) throw notFound();
        res.json({ success: true, data: product });
    }),

    uploadImage: asyncHandler(async (req, res) => {
        if (!await productModel.findByIdForAdmin(req.params.id)) throw notFound();

        const image = await productImageService.save(req.body);
        res.json({ success: true, data: await setImage(req.params.id, image) });
    }),

    removeImage: asyncHandler(async (req, res) => {
        res.json({ success: true, data: await setImage(req.params.id, null) });
    })
};

module.exports = adminProductController;
