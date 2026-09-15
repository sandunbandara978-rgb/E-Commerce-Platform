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
exports.PAYMENT_OUTCOMES = exports.ORDER_STATUSES = void 0;
const mongoose_1 = __importStar(require("mongoose"));
// ─── Enums ────────────────────────────────────────────────────────────────────
exports.ORDER_STATUSES = [
    'PENDING_PAYMENT',
    'PAID',
    'FAILED',
    'CANCELLED',
    'REFUNDED',
    'TIMED_OUT',
];
exports.PAYMENT_OUTCOMES = ['SUCCESS', 'FAILURE', 'TIMEOUT'];
// ─── Sub-document Schemas ─────────────────────────────────────────────────────
const OrderItemSchema = new mongoose_1.Schema({
    productId: {
        type: mongoose_1.Schema.Types.ObjectId,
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
}, { _id: false });
const PaymentDetailsSchema = new mongoose_1.Schema({
    transactionRef: { type: String },
    outcome: {
        type: String,
        enum: exports.PAYMENT_OUTCOMES,
    },
    paidAt: { type: Date },
    failureReason: { type: String },
}, { _id: false });
// ─── Order Schema ─────────────────────────────────────────────────────────────
const OrderSchema = new mongoose_1.Schema({
    items: {
        type: [OrderItemSchema],
        required: true,
        validate: {
            validator: (v) => v.length > 0,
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
        enum: exports.ORDER_STATUSES,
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
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
// ─── Indexes ──────────────────────────────────────────────────────────────────
// Sparse unique index: only enforce uniqueness where idempotencyKey exists
// This prevents duplicate checkout attempts for the same idempotency key
OrderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
// Compound index for cleanup worker: status + reservedUntil
OrderSchema.index({ status: 1, reservedUntil: 1 });
// Chronological sort by creation
OrderSchema.index({ createdAt: -1 });
// ─── Virtuals ─────────────────────────────────────────────────────────────────
OrderSchema.virtual('isExpired').get(function () {
    if (!this.reservedUntil)
        return false;
    return new Date() > this.reservedUntil;
});
OrderSchema.virtual('canBeCancelled').get(function () {
    return this.status === 'PENDING_PAYMENT' || this.status === 'PAID';
});
// ─── Model ────────────────────────────────────────────────────────────────────
const Order = mongoose_1.default.model('Order', OrderSchema);
exports.default = Order;
//# sourceMappingURL=Order.js.map