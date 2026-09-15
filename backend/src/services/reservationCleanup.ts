import cron from 'node-cron';
import mongoose from 'mongoose';
import Order from '../models/Order';
import Product from '../models/Product';

const CLEANUP_INTERVAL_SECONDS = parseInt(process.env.CLEANUP_INTERVAL_SECONDS || '60', 10);

// Convert seconds to cron expression
function secondsToCron(seconds: number): string {
  if (seconds < 60) return `*/${seconds} * * * * *`; // non-standard 6-field
  const minutes = Math.floor(seconds / 60);
  return `*/${Math.max(1, minutes)} * * * *`;
}

/**
 * Finds all PENDING_PAYMENT orders whose reservedUntil has passed,
 * and atomically returns their reserved stock to available inventory.
 */
async function releaseExpiredReservations(): Promise<void> {
  const now = new Date();

  const expiredOrders = await Order.find({
    status: 'PENDING_PAYMENT',
    reservedUntil: { $lte: now },
  }).lean();

  if (expiredOrders.length === 0) return;

  console.log(`🕐 [Cleanup] Found ${expiredOrders.length} expired reservation(s). Releasing...`);

  for (const order of expiredOrders) {
    try {
      // Try with transaction; fall back to non-transactional on standalone
      let session: mongoose.ClientSession | null = null;
      try {
        session = await mongoose.startSession();
        await session.withTransaction(async () => {
          await _doRelease(order, now, session!);
        });
      } catch (txErr: unknown) {
        const msg = (txErr as Error)?.message || '';
        if (
          msg.includes('Transaction numbers') ||
          msg.includes('replica set') ||
          msg.includes('ReplicaSetNoPrimary') ||
          (txErr as any)?.code === 20
        ) {
          await _doRelease(order, now, null);
        } else {
          throw txErr;
        }
      } finally {
        if (session) await session.endSession();
      }

      console.log(`  ✅ Released reservation for Order ${order._id}`);
    } catch (err) {
      console.error(`  ❌ Failed to release Order ${order._id}:`, err);
    }
  }
}

async function _doRelease(
  order: { _id: mongoose.Types.ObjectId; items: { productId: mongoose.Types.ObjectId; quantity: number }[] },
  now: Date,
  session: mongoose.ClientSession | null
): Promise<void> {
  for (const item of order.items) {
    await Product.findOneAndUpdate(
      { _id: item.productId },
      { $inc: { stock: item.quantity, reservedStock: -item.quantity } },
      session ? { session } : {}
    );
  }

  await Order.findOneAndUpdate(
    { _id: order._id, status: 'PENDING_PAYMENT' },
    {
      $set: {
        status: 'TIMED_OUT',
        reservedUntil: undefined,
        'paymentDetails.failureReason': `Reservation expired at ${now.toISOString()}. Stock released.`,
      },
    },
    session ? { session } : {}
  );
}


/**
 * Starts the background cleanup worker.
 * Runs on a cron schedule defined by CLEANUP_INTERVAL_SECONDS.
 */
export function startReservationCleanup(): void {
  const cronExpression = secondsToCron(CLEANUP_INTERVAL_SECONDS);
  const isSecondLevel = CLEANUP_INTERVAL_SECONDS < 60;

  console.log(
    `🔁 [Cleanup] Reservation cleanup worker starting — interval: ${CLEANUP_INTERVAL_SECONDS}s (cron: "${cronExpression}")`
  );

  if (isSecondLevel) {
    // node-cron supports 6-field (seconds) only with scheduled task options
    cron.schedule(cronExpression, async () => {
      try {
        await releaseExpiredReservations();
      } catch (err) {
        console.error('❌ [Cleanup] Unhandled error in cleanup worker:', err);
      }
    }, { scheduled: true });
  } else {
    cron.schedule(cronExpression, async () => {
      try {
        await releaseExpiredReservations();
      } catch (err) {
        console.error('❌ [Cleanup] Unhandled error in cleanup worker:', err);
      }
    });
  }

  // Run once immediately on startup
  setTimeout(async () => {
    try {
      await releaseExpiredReservations();
    } catch (err) {
      console.error('❌ [Cleanup] Initial run error:', err);
    }
  }, 5000);

  console.log('✅ [Cleanup] Reservation cleanup worker is running.');
}
