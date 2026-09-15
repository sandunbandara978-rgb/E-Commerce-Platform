import mongoose, { Document, Model } from 'mongoose';
export interface IProduct extends Document {
    _id: mongoose.Types.ObjectId;
    name: string;
    description: string;
    price: number;
    stock: number;
    reservedStock: number;
    category: string;
    tags: string[];
    imageUrl: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const Product: Model<IProduct>;
export default Product;
//# sourceMappingURL=Product.d.ts.map