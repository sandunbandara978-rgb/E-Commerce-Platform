"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
// ─── Schema ───────────────────────────────────────────────────────────────────
const ProductSchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
        maxlength: [200, 'Name cannot exceed 200 characters'],
    },
    description: {
        type: String,
        required: [true, 'Product description is required'],
        trim: true,
        maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative'],
    },
    stock: {
        type: Number,
        required: true,
        min: [0, 'Stock cannot be negative'],
        default: 0,
    },
    reservedStock: {
        type: Number,
        required: true,
        min: [0, 'Reserved stock cannot be negative'],
        default: 0,
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        trim: true,
        index: true,
    },
    tags: {
        type: [String],
        default: [],
    },
    imageUrl: {
        type: String,
        default: '',
    },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
// ─── Indexes ──────────────────────────────────────────────────────────────────
// Full-text search index on name + description
ProductSchema.index({ name: 'text', description: 'text' }, { weights: { name: 10, description: 5 } });
// Compound index for category + price range queries
ProductSchema.index({ category: 1, price: 1 });
// Index for stock-availability filter
ProductSchema.index({ stock: 1 });
// ─── Virtuals ─────────────────────────────────────────────────────────────────
ProductSchema.virtual('totalStock').get(function () {
    return this.stock + this.reservedStock;
});
ProductSchema.virtual('isAvailable').get(function () {
    return this.stock > 0;
});
// ─── Model ────────────────────────────────────────────────────────────────────
const Product = mongoose_1.default.model('Product', ProductSchema);
exports.default = Product;
//# sourceMappingURL=Product.js.map