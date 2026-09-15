"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCheckoutSession = createCheckoutSession;
exports.processPayment = processPayment;
exports.cancelAndRefundOrder = cancelAndRefundOrder;
exports.getOrderHistory = getOrderHistory;
exports.getOrderById = getOrderById;
const mongoose_1 = __importDefault(require("mongoose"));
const uuid_1 = require("uuid");
const Product_1 = __importDefault(require("../models/Product"));
const Order_1 = __importDefault(require("../models/Order"));
const RESERVATION_EXPIRY_MINUTES = parseInt(process.env.RESERVATION_EXPIRY_MINUTES || '5', 10);
const PAYMENT_TIMEOUT_MS = parseInt(process.env.PAYMENT_TIMEOUT_MS || '12000', 10);
// ─── Transaction Compatibility Shim ───────────────────────────────────────────
// MongoDB transactions require a replica set. On a standalone instance (common
// in local dev), we fall back to a regular session without withTransaction().
// In production with Atlas or a local replica set, full ACID semantics apply.
async function runWithTransaction(fn) {
    let session = null;
    try {
        session = await mongoose_1.default.startSession();
        try {
            await session.withTransaction(() => fn(session));
        }
        catch (txErr) {
            // If transactions aren't supported (standalone), run without them
            const msg = txErr?.message || '';
            if (msg.includes('Transaction numbers') ||
                msg.includes('replica set') ||
                msg.includes('ReplicaSetNoPrimary') ||
                txErr?.code === 20) {
                console.warn('⚠️  Transactions not supported (standalone MongoDB). Running without ACID guarantees.');
                await session.endSession();
                session = null;
                await fn(null);
            }
            else {
                throw txErr;
            }
        }
    }
    finally {
        if (session)
            await session.endSession();
    }
}
// ─── POST /api/orders/checkout ────────────────────────────────────────────────
// Atomically reserves inventory within a multi-document MongoDB transaction.
async function createCheckoutSession(req, res, next) {
    const { items, idempotencyKey } = req.body;
    // ── Validate input ──────────────────────────────────────────────────────────
    if (!idempotencyKey || typeof idempotencyKey !== 'string') {
        res.status(400).json({ success: false, message: 'idempotencyKey is required' });
        return;
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({ success: false, message: 'Cart items are required' });
        return;
    }
    for (const item of items) {
        if (!mongoose_1.default.Types.ObjectId.isValid(item.productId)) {
            res.status(400).json({ success: false, message: `Invalid productId: ${item.productId}` });
            return;
        }
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
            res.status(400).json({ success: false, message: `Invalid quantity for product ${item.productId}` });
            return;
        }
    }
    // ── Idempotency: check for existing order with this key ─────────────────────
    const existingOrder = await Order_1.default.findOne({ idempotencyKey }).lean();
    if (existingOrder) {
        res.status(200).json({
            success: true,
            message: 'Order already created for this idempotency key',
            data: existingOrder,
        });
        return;
    }
    // ── Start MongoDB ACID transaction (with standalone fallback) ───────────────
    let createdOrder = null;
    try {
        await runWithTransaction(async (session) => {
            const orderItems = [];
            let totalAmount = 0;
            for (const cartItem of items) {
                // Fetch product (inside session if available)
                const product = session
                    ? await Product_1.default.findById(cartItem.productId).session(session)
                    : await Product_1.default.findById(cartItem.productId);
                if (!product) {
                    throw Object.assign(new Error(`Product not found: ${cartItem.productId}`), { statusCode: 404 });
                }
                // ── Optimistic concurrency: check availability ─────────────────────
                if (product.stock < cartItem.quantity) {
                    throw Object.assign(new Error(`Insufficient stock for "${product.name}". Requested: ${cartItem.quantity}, Available: ${product.stock}`), { statusCode: 409 });
                }
                // ── Atomic conditional update (the concurrency guard) ────────────────
                const updated = await Product_1.default.findOneAndUpdate({
                    _id: cartItem.productId,
                    stock: { $gte: cartItem.quantity },
                }, {
                    $inc: {
                        stock: -cartItem.quantity,
                        reservedStock: cartItem.quantity,
                    },
                }, { new: true, ...(session ? { session } : {}) });
                if (!updated) {
                    throw Object.assign(new Error(`Stock reservation failed for "${product.name}" — may have been claimed by another checkout. Please try again.`), { statusCode: 409 });
                }
                orderItems.push({
                    productId: product._id,
                    name: product.name,
                    quantity: cartItem.quantity,
                    unitPrice: product.price,
                });
                totalAmount += product.price * cartItem.quantity;
            }
            const reservedUntil = new Date(Date.now() + RESERVATION_EXPIRY_MINUTES * 60 * 1000);
            const [order] = await Order_1.default.create([
                {
                    items: orderItems,
                    totalAmount: Math.round(totalAmount * 100) / 100,
                    status: 'PENDING_PAYMENT',
                    idempotencyKey,
                    reservedUntil,
                },
            ], session ? { session } : {});
            createdOrder = order;
        });
        res.status(201).json({
            success: true,
            message: 'Checkout session created. Inventory reserved.',
            data: createdOrder,
        });
    }
    catch (error) {
        const err = error;
        if (err.statusCode) {
            res.status(err.statusCode).json({ success: false, message: err.message });
        }
        else {
            next(error);
        }
    }
}
// ─── POST /api/orders/:id/payment ─────────────────────────────────────────────
// Idempotent mock payment processor.
async function processPayment(req, res, next) {
    const { id } = req.params;
    const { paymentMode, idempotencyKey } = req.body;
    if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'Invalid order ID' });
        return;
    }
    if (!['SUCCESS', 'FAILURE', 'TIMEOUT'].includes(paymentMode)) {
        res.status(400).json({ success: false, message: 'paymentMode must be SUCCESS, FAILURE, or TIMEOUT' });
        return;
    }
    if (!idempotencyKey) {
        res.status(400).json({ success: false, message: 'idempotencyKey is required' });
        return;
    }
    const order = await Order_1.default.findById(id);
    if (!order) {
        res.status(404).json({ success: false, message: 'Order not found' });
        return;
    }
    // ── Idempotency: if already processed, return existing result ───────────────
    if (order.status !== 'PENDING_PAYMENT') {
        res.status(200).json({
            success: true,
            message: `Order already processed with status: ${order.status}`,
            data: order,
        });
        return;
    }
    // ── Check that idempotency key matches ───────────────────────────────────────
    if (order.idempotencyKey !== idempotencyKey) {
        res.status(409).json({
            success: false,
            message: 'Idempotency key mismatch. Duplicate or tampered request rejected.',
        });
        return;
    }
    // ── Check reservation expiry ─────────────────────────────────────────────────
    if (order.reservedUntil && new Date() > order.reservedUntil) {
        res.status(410).json({
            success: false,
            message: 'Checkout session has expired. Please start a new checkout.',
        });
        return;
    }
    // ── Simulate TIMEOUT mode ────────────────────────────────────────────────────
    if (paymentMode === 'TIMEOUT') {
        await new Promise((resolve) => setTimeout(resolve, PAYMENT_TIMEOUT_MS));
        try {
            await runWithTransaction(async (session) => {
                for (const item of order.items) {
                    await Product_1.default.findOneAndUpdate({ _id: item.productId }, { $inc: { stock: item.quantity, reservedStock: -item.quantity } }, session ? { session } : {});
                }
                order.status = 'TIMED_OUT';
                order.paymentDetails = {
                    outcome: 'TIMEOUT',
                    failureReason: 'Payment gateway timed out. Reservation released.',
                };
                await order.save(session ? { session } : {});
            });
            res.status(504).json({
                success: false,
                message: 'Payment gateway timed out. Your reservation has been released.',
                data: order,
            });
        }
        catch (err) {
            next(err);
        }
        return;
    }
    try {
        await runWithTransaction(async (session) => {
            const transactionRef = `TXN-${(0, uuid_1.v4)().toUpperCase().replace(/-/g, '').slice(0, 16)}`;
            if (paymentMode === 'SUCCESS') {
                for (const item of order.items) {
                    await Product_1.default.findOneAndUpdate({ _id: item.productId }, { $inc: { reservedStock: -item.quantity } }, session ? { session } : {});
                }
                order.status = 'PAID';
                order.reservedUntil = undefined;
                order.paymentDetails = { transactionRef, outcome: 'SUCCESS', paidAt: new Date() };
            }
            else {
                for (const item of order.items) {
                    await Product_1.default.findOneAndUpdate({ _id: item.productId }, { $inc: { stock: item.quantity, reservedStock: -item.quantity } }, session ? { session } : {});
                }
                order.status = 'FAILED';
                order.paymentDetails = {
                    transactionRef,
                    outcome: 'FAILURE',
                    failureReason: 'Payment declined by gateway.',
                };
            }
            await order.save(session ? { session } : {});
        });
        const statusCode = paymentMode === 'SUCCESS' ? 200 : 402;
        res.status(statusCode).json({
            success: paymentMode === 'SUCCESS',
            message: paymentMode === 'SUCCESS'
                ? 'Payment successful. Order confirmed!'
                : 'Payment failed. Reserved inventory has been released.',
            data: order,
        });
    }
    catch (error) {
        next(error);
    }
}
// ─── POST /api/orders/:id/cancel ──────────────────────────────────────────────
// Atomically cancels an order and restores stock.
async function cancelAndRefundOrder(req, res, next) {
    const { id } = req.params;
    if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'Invalid order ID' });
        return;
    }
    const order = await Order_1.default.findById(id);
    if (!order) {
        res.status(404).json({ success: false, message: 'Order not found' });
        return;
    }
    const cancellableStatuses = ['PENDING_PAYMENT', 'PAID'];
    if (!cancellableStatuses.includes(order.status)) {
        res.status(409).json({
            success: false,
            message: `Cannot cancel order with status "${order.status}". Only PENDING_PAYMENT or PAID orders can be cancelled.`,
        });
        return;
    }
    const wasPaid = order.status === 'PAID';
    const newStatus = wasPaid ? 'REFUNDED' : 'CANCELLED';
    try {
        await runWithTransaction(async (session) => {
            for (const item of order.items) {
                if (wasPaid) {
                    await Product_1.default.findOneAndUpdate({ _id: item.productId }, { $inc: { stock: item.quantity } }, session ? { session } : {});
                }
                else {
                    await Product_1.default.findOneAndUpdate({ _id: item.productId }, { $inc: { stock: item.quantity, reservedStock: -item.quantity } }, session ? { session } : {});
                }
            }
            order.status = newStatus;
            order.reservedUntil = undefined;
            if (wasPaid) {
                const refundRef = `REF-${(0, uuid_1.v4)().toUpperCase().replace(/-/g, '').slice(0, 14)}`;
                order.paymentDetails = {
                    ...order.paymentDetails,
                    failureReason: `Refunded on ${new Date().toISOString()} — Ref: ${refundRef}`,
                };
            }
            await order.save(session ? { session } : {});
        });
        res.json({
            success: true,
            message: wasPaid
                ? 'Refund processed successfully. Stock has been restored.'
                : 'Order cancelled. Reserved inventory has been released.',
            data: order,
        });
    }
    catch (error) {
        next(error);
    }
}
// ─── GET /api/orders ──────────────────────────────────────────────────────────
async function getOrderHistory(req, res, next) {
    try {
        const { page = '1', limit = '20' } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
        const skip = (pageNum - 1) * limitNum;
        const [orders, total] = await Promise.all([
            Order_1.default.find()
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Order_1.default.countDocuments(),
        ]);
        res.json({
            success: true,
            data: orders,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum),
            },
        });
    }
    catch (error) {
        next(error);
    }
}
// ─── GET /api/orders/:id ──────────────────────────────────────────────────────
async function getOrderById(req, res, next) {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
            res.status(400).json({ success: false, message: 'Invalid order ID' });
            return;
        }
        const order = await Order_1.default.findById(id).lean();
        if (!order) {
            res.status(404).json({ success: false, message: 'Order not found' });
            return;
        }
        res.json({ success: true, data: order });
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=orderController.js.map