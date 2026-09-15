import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Interface ────────────────────────────────────────────────────────────────

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  price: number;
  stock: number;          // Available (purchasable) units
  reservedStock: number;  // Temporarily held units during pending payments
  category: string;
  tags: string[];
  imageUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ───────────────────────────────────────────────────────────────────

const ProductSchema = new Schema<IProduct>(
  {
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Full-text search index on name + description
ProductSchema.index({ name: 'text', description: 'text' }, { weights: { name: 10, description: 5 } });

// Compound index for category + price range queries
ProductSchema.index({ category: 1, price: 1 });

// Index for stock-availability filter
ProductSchema.index({ stock: 1 });

// ─── Virtuals ─────────────────────────────────────────────────────────────────

ProductSchema.virtual('totalStock').get(function (this: IProduct) {
  return this.stock + this.reservedStock;
});

ProductSchema.virtual('isAvailable').get(function (this: IProduct) {
  return this.stock > 0;
});

// ─── Model ────────────────────────────────────────────────────────────────────

const Product: Model<IProduct> = mongoose.model<IProduct>('Product', ProductSchema);

export default Product;
