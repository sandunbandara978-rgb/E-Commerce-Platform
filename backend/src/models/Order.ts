import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
  'TIMED_OUT',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_OUTCOMES = ['SUCCESS', 'FAILURE', 'TIMEOUT'] as const;
export type PaymentOutcome = (typeof PAYMENT_OUTCOMES)[number];

// ─── Sub-document Interfaces ──────────────────────────────────────────────────

export interface IOrderItem {
  productId: mongoose.Types.ObjectId;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface IPaymentDetails {
  transactionRef?: string;
  outcome?: PaymentOutcome;
  paidAt?: Date;
  failureReason?: string;
}

// ─── Order Interface ──────────────────────────────────────────────────────────

export interface IOrder extends Document {
  _id: mongoose.Types.ObjectId;
  items: IOrderItem[];
  totalAmount: number;
  status: OrderStatus;
  idempotencyKey: string;
  reservedUntil?: Date;
  paymentDetails?: IPaymentDetails;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Sub-document Schemas ─────────────────────────────────────────────────────

const OrderItemSchema = new Schema<IOrderItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, 'Unit price cannot be negative'],
    },
  },
  { _id: false }
);

const PaymentDetailsSchema = new Schema<IPaymentDetails>(
  {
    transactionRef: { type: String },
    outcome: {
      type: String,
      enum: PAYMENT_OUTCOMES,
    },
    paidAt: { type: Date },
    failureReason: { type: String },
  },
  { _id: false }
);

// ─── Order Schema ─────────────────────────────────────────────────────────────

const OrderSchema = new Schema<IOrder>(
  {
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (v: IOrderItem[]) => v.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'PENDING_PAYMENT',
      index: true,
    },
    idempotencyKey: {
      type: String,
      required: [true, 'Idempotency key is required'],
      trim: true,
    },
    reservedUntil: {
      type: Date,
      index: true, // Index for efficient expiry queries in cleanup worker
    },
    paymentDetails: {
      type: PaymentDetailsSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Sparse unique index: only enforce uniqueness where idempotencyKey exists
// This prevents duplicate checkout attempts for the same idempotency key
OrderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

// Compound index for cleanup worker: status + reservedUntil
OrderSchema.index({ status: 1, reservedUntil: 1 });

// Chronological sort by creation
OrderSchema.index({ createdAt: -1 });

// ─── Virtuals ─────────────────────────────────────────────────────────────────

OrderSchema.virtual('isExpired').get(function (this: IOrder) {
  if (!this.reservedUntil) return false;
  return new Date() > this.reservedUntil;
});

OrderSchema.virtual('canBeCancelled').get(function (this: IOrder) {
  return this.status === 'PENDING_PAYMENT' || this.status === 'PAID';
});

// ─── Model ────────────────────────────────────────────────────────────────────

const Order: Model<IOrder> = mongoose.model<IOrder>('Order', OrderSchema);

export default Order;
