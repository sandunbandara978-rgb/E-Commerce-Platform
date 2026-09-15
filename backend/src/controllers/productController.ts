import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product';

// ─── GET /api/products ────────────────────────────────────────────────────────
// Supports: search (text), category, minPrice, maxPrice, inStock, page, limit

export async function getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      inStock,
      page = '1',
      limit = '12',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query as Record<string, string>;

    // Build filter object
    const filter: mongoose.FilterQuery<typeof Product> = {};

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
      if (minPrice !== undefined) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = parseFloat(maxPrice);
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
    const sortOptions: Record<string, 1 | -1> = {};

    // When doing text search, optionally include score sort
    if (search && search.trim()) {
      sortOptions.score = { $meta: 'textScore' } as unknown as 1 | -1;
    } else {
      const validSortFields = ['price', 'name', 'createdAt', 'stock'];
      const safeSortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
      sortOptions[safeSortField] = sortDirection;
    }

    const projection = search && search.trim() ? { score: { $meta: 'textScore' } } : {};

    const [products, total] = await Promise.all([
      Product.find(filter, projection)
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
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
  } catch (error) {
    next(error);
  }
}

// ─── GET /api/products/categories ─────────────────────────────────────────────

export async function getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const categories = await Product.distinct('category');
    res.json({ success: true, data: categories.sort() });
  } catch (error) {
    next(error);
  }
}

// ─── GET /api/products/:id ────────────────────────────────────────────────────

export async function getProductById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid product ID format' });
      return;
    }

    const product = await Product.findById(id).lean();

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}
