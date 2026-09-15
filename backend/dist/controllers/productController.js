"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProducts = getProducts;
exports.getCategories = getCategories;
exports.getProductById = getProductById;
const mongoose_1 = __importDefault(require("mongoose"));
const Product_1 = __importDefault(require("../models/Product"));
// ─── GET /api/products ────────────────────────────────────────────────────────
// Supports: search (text), category, minPrice, maxPrice, inStock, page, limit
async function getProducts(req, res, next) {
    try {
        const { search, category, minPrice, maxPrice, inStock, page = '1', limit = '12', sortBy = 'createdAt', sortOrder = 'desc', } = req.query;
        // Build filter object
        const filter = {};
        // Full-text search across name + description
        if (search && search.trim()) {
            filter.$text = { $search: search.trim() };
        }
        // Category filter (case-insensitive)
        if (category && category !== 'all') {
            filter.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
        }
        // Price range filter
        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};
            if (minPrice !== undefined)
                filter.price.$gte = parseFloat(minPrice);
            if (maxPrice !== undefined)
                filter.price.$lte = parseFloat(maxPrice);
        }
        // In-stock filter
        if (inStock === 'true') {
            filter.stock = { $gt: 0 };
        }
        // Pagination
        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
        const skip = (pageNum - 1) * limitNum;
        // Sort options
        const sortDirection = sortOrder === 'asc' ? 1 : -1;
        const sortOptions = {};
        // When doing text search, optionally include score sort
        if (search && search.trim()) {
            sortOptions.score = { $meta: 'textScore' };
        }
        else {
            const validSortFields = ['price', 'name', 'createdAt', 'stock'];
            const safeSortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
            sortOptions[safeSortField] = sortDirection;
        }
        const projection = search && search.trim() ? { score: { $meta: 'textScore' } } : {};
        const [products, total] = await Promise.all([
            Product_1.default.find(filter, projection)
                .sort(sortOptions)
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Product_1.default.countDocuments(filter),
        ]);
        res.json({
            success: true,
            data: products,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum),
                hasMore: pageNum * limitNum < total,
            },
        });
    }
    catch (error) {
        next(error);
    }
}
// ─── GET /api/products/categories ─────────────────────────────────────────────
async function getCategories(req, res, next) {
    try {
        const categories = await Product_1.default.distinct('category');
        res.json({ success: true, data: categories.sort() });
    }
    catch (error) {
        next(error);
    }
}
// ─── GET /api/products/:id ────────────────────────────────────────────────────
async function getProductById(req, res, next) {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
            res.status(400).json({ success: false, message: 'Invalid product ID format' });
            return;
        }
        const product = await Product_1.default.findById(id).lean();
        if (!product) {
            res.status(404).json({ success: false, message: 'Product not found' });
            return;
        }
        res.json({ success: true, data: product });
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=productController.js.map