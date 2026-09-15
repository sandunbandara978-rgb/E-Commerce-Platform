"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startReservationCleanup = startReservationCleanup;
const node_cron_1 = __importDefault(require("node-cron"));
const mongoose_1 = __importDefault(require("mongoose"));
const Order_1 = __importDefault(require("../models/Order"));
const Product_1 = __importDefault(require("../models/Product"));
const CLEANUP_INTERVAL_SECONDS = parseInt(process.env.CLEANUP_INTERVAL_SECONDS || '60', 10);
// Convert seconds to cron expression
function secondsToCron(seconds) {
    if (seconds < 60)
        return `*/${seconds} * * * * *`; // non-standard 6-field
    const minutes = Math.floor(seconds / 60);
    return `*/${Math.max(1, minutes)} * * * *`;
}
/**
 * Finds all PENDING_PAYMENT orders whose reservedUntil has passed,
 * and atomically returns their reserved stock to available inventory.
 */
async function releaseExpiredReservations() {
    const now = new Date();
    const expiredOrders = await Order_1.default.find({
        status: 'PENDING_PAYMENT',
        reservedUntil: { $lte: now },
    }).lean();
    if (expiredOrders.length === 0)
        return;
    console.log(`🕐 [Cleanup] Found ${expiredOrders.length} expired reservation(s). Releasing...`);
    for (const order of expiredOrders) {
        try {
            // Try with transaction; fall back to non-transactional on standalone
            let session = null;
            try {
                session = await mongoose_1.default.startSession();
                await session.withTransaction(async () => {
                    await _doRelease(order, now, session);
                });
            }
            catch (txErr) {
                const msg = txErr?.message || '';
                if (msg.includes('Transaction numbers') ||
                    msg.includes('replica set') ||
                    msg.includes('ReplicaSetNoPrimary') ||
                    txErr?.code === 20) {
                    await _doRelease(order, now, null);
                }
                else {
                    throw txErr;
                }
            }
            finally {
                if (session)
                    await session.endSession();
            }
            console.log(`  ✅ Released reservation for Order ${order._id}`);
        }
        catch (err) {
            console.error(`  ❌ Failed to release Order ${order._id}:`, err);
        }
    }
}
async function _doRelease(order, now, session) {
    for (const item of order.items) {
        await Product_1.default.findOneAndUpdate({ _id: item.productId }, { $inc: { stock: item.quantity, reservedStock: -item.quantity } }, session ? { session } : {});
    }
    await Order_1.default.findOneAndUpdate({ _id: order._id, status: 'PENDING_PAYMENT' }, {
        $set: {
            status: 'TIMED_OUT',
            reservedUntil: undefined,
            'paymentDetails.failureReason': `Reservation expired at ${now.toISOString()}. Stock released.`,
        },
    }, session ? { session } : {});
}
/**
 * Starts the background cleanup worker.
 * Runs on a cron schedule defined by CLEANUP_INTERVAL_SECONDS.
 */
function startReservationCleanup() {
    const cronExpression = secondsToCron(CLEANUP_INTERVAL_SECONDS);
    const isSecondLevel = CLEANUP_INTERVAL_SECONDS < 60;
    console.log(`🔁 [Cleanup] Reservation cleanup worker starting — interval: ${CLEANUP_INTERVAL_SECONDS}s (cron: "${cronExpression}")`);
    if (isSecondLevel) {
        // node-cron supports 6-field (seconds) only with scheduled task options
        node_cron_1.default.schedule(cronExpression, async () => {
            try {
                await releaseExpiredReservations();
            }
            catch (err) {
                console.error('❌ [Cleanup] Unhandled error in cleanup worker:', err);
            }
        }, { scheduled: true });
    }
    else {
        node_cron_1.default.schedule(cronExpression, async () => {
            try {
                await releaseExpiredReservations();
            }
            catch (err) {
                console.error('❌ [Cleanup] Unhandled error in cleanup worker:', err);
            }
        });
    }
    // Run once immediately on startup
    setTimeout(async () => {
        try {
            await releaseExpiredReservations();
        }
        catch (err) {
            console.error('❌ [Cleanup] Initial run error:', err);
        }
    }, 5000);
    console.log('✅ [Cleanup] Reservation cleanup worker is running.');
}
//# sourceMappingURL=reservationCleanup.js.map