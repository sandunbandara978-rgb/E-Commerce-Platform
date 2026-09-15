import React, { useState } from 'react';
import {
  X,
  CreditCard,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  AlertTriangle,
  ShoppingBag,
  Zap,
  RotateCcw,
} from 'lucide-react';
import type { Order, PaymentMode } from '../api/client';
import { orderApi, generateIdempotencyKey } from '../api/client';
import { useCart } from '../context/CartContext';
import { useNotification } from '../context/NotificationContext';
import { formatLKR } from '../utils/currency';
import axios from 'axios';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface CheckoutModalProps {
  onClose: () => void;
  onOrderComplete: () => void;
}

// ─── Payment Mode Config ────────────────────────────────────────────────────────

const PAYMENT_MODES: {
  mode: PaymentMode;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  border: string;
}[] = [
  {
    mode: 'SUCCESS',
    label: 'Simulate Success',
    description: 'Order confirmed, inventory finalized',
    icon: <CheckCircle size={18} />,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
  },
  {
    mode: 'FAILURE',
    label: 'Simulate Failure',
    description: 'Payment declined, stock released',
    icon: <XCircle size={18} />,
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
  },
  {
    mode: 'TIMEOUT',
    label: 'Simulate Timeout',
    description: 'Gateway timeout, reservation released',
    icon: <Clock size={18} />,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
  },
];

// ─── Phase Types ───────────────────────────────────────────────────────────────

type CheckoutPhase = 'summary' | 'reserving' | 'payment' | 'processing' | 'result';

// ─── Component ─────────────────────────────────────────────────────────────────

export default function CheckoutModal({ onClose, onOrderComplete }: CheckoutModalProps) {
  const { items, totalPrice, clearCart } = useCart();
  const { success, error: notifyError, warning, info } = useNotification();

  const [phase, setPhase] = useState<CheckoutPhase>('summary');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('SUCCESS');
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [resultMessage, setResultMessage] = useState('');
  const [resultSuccess, setResultSuccess] = useState(false);
  const [idempotencyKey] = useState(() => generateIdempotencyKey());
  const [errorMsg, setErrorMsg] = useState('');

  // ── Step 1: Create checkout session (reserve inventory) ──────────────────────
  async function handleReserveInventory() {
    setPhase('reserving');
    setErrorMsg('');
    try {
      const cartItems = items.map((i) => ({
        productId: i.product._id,
        quantity: i.quantity,
      }));

      const response = await orderApi.createCheckout(cartItems, idempotencyKey);
      setCurrentOrder(response.data);
      success('Inventory reserved!', 'Complete payment within 5 minutes.');
      setPhase('payment');
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || 'Checkout failed. Please try again.'
        : 'An unexpected error occurred.';
      setErrorMsg(message);
      setPhase('summary');
      notifyError('Checkout failed', message);
    }
  }

  // ── Step 2: Process payment ──────────────────────────────────────────────────
  async function handleProcessPayment() {
    if (!currentOrder) return;
    setPhase('processing');
    setErrorMsg('');

    if (paymentMode === 'TIMEOUT') {
      info('Processing payment…', 'Simulating gateway timeout (~12s). Please wait.');
    }

    try {
      const response = await orderApi.processPayment(
        currentOrder._id,
        paymentMode,
        idempotencyKey
      );

      const order = response.data;
      setCurrentOrder(order);

      if (order.status === 'PAID') {
        setResultSuccess(true);
        setResultMessage(`Payment successful! Order #${order._id.slice(-8).toUpperCase()} confirmed.`);
        clearCart();
        success('Order placed!', 'Thank you for your purchase.');
      } else if (order.status === 'FAILED') {
        setResultSuccess(false);
        setResultMessage('Payment was declined. Your reserved inventory has been released.');
        notifyError('Payment failed', 'Please try again with a different payment method.');
      } else if (order.status === 'TIMED_OUT') {
        setResultSuccess(false);
        setResultMessage('Payment gateway timed out. Your reservation has been released. Please start a new checkout.');
        warning('Checkout expired', 'Please start a new checkout session.');
      }

      setPhase('result');
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || 'Payment processing failed.'
        : 'An unexpected error occurred.';
      setErrorMsg(message);

      // If we get a 504 (timeout), it was still processed
      if (axios.isAxiosError(err) && err.response?.status === 504) {
        setResultSuccess(false);
        setResultMessage('Payment gateway timed out. Your reservation has been released.');
        setPhase('result');
      } else {
        setPhase('payment');
      }
      notifyError('Payment error', message);
    }
  }

  // ── Render helpers ───────────────────────────────────────────────────────────

  function renderSummaryPhase() {
    return (
      <>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center">
            <ShoppingBag size={20} className="text-indigo-400" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-white">Order Summary</h2>
            <p className="text-sm text-slate-400">{items.length} item{items.length !== 1 ? 's' : ''} in cart</p>
          </div>
        </div>

        {/* Items */}
        <div className="space-y-2 mb-5 max-h-56 overflow-y-auto pr-1">
          {items.map(({ product, quantity }) => (
            <div
              key={product._id}
              className="flex items-center justify-between p-3 rounded-xl bg-white/[0.025] border border-white/5"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-surface-700">
                  {product.imageUrl && (
                    <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200 line-clamp-1">{product.name}</p>
                  <p className="text-xs text-slate-500">{quantity}× @ {formatLKR(product.price)}</p>
                </div>
              </div>
              <span className="text-sm font-bold text-indigo-300 shrink-0">
                {formatLKR(product.price * quantity)}
              </span>
            </div>
          ))}
        </div>

        <hr className="divider mb-4" />

        {/* Total */}
        <div className="flex items-center justify-between mb-6">
          <span className="font-bold text-white">Total</span>
          <span className="text-2xl font-bold gradient-text">{formatLKR(totalPrice)}</span>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 mb-4">
            <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-300">{errorMsg}</p>
          </div>
        )}

        <button
          id="reserve-inventory-btn"
          onClick={handleReserveInventory}
          className="btn-primary w-full justify-center py-3 text-base"
        >
          <Zap size={16} />
          Reserve Inventory & Proceed
        </button>
      </>
    );
  }

  function renderReservingPhase() {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <div className="w-16 h-16 rounded-full bg-indigo-600/20 flex items-center justify-center">
          <Loader2 size={28} className="text-indigo-400 animate-spin" />
        </div>
        <div className="text-center">
          <p className="font-bold text-white mb-1">Reserving Inventory…</p>
          <p className="text-sm text-slate-400">
            Atomically locking stock for your items. This ensures no overselling.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
          <span className="text-xs text-indigo-300">Running MongoDB transaction…</span>
        </div>
      </div>
    );
  }

  function renderPaymentPhase() {
    return (
      <>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/20 flex items-center justify-center">
            <CreditCard size={20} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-white">Mock Payment Gateway</h2>
            <p className="text-sm text-slate-400">Select an outcome to simulate</p>
          </div>
        </div>

        {/* Reservation info */}
        {currentOrder?.reservedUntil && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-5">
            <Clock size={14} className="text-amber-400 shrink-0" />
            <p className="text-xs text-amber-300">
              Inventory reserved until{' '}
              <strong>{new Date(currentOrder.reservedUntil).toLocaleTimeString()}</strong>. Complete
              payment before expiry.
            </p>
          </div>
        )}

        {/* Idempotency key display */}
        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 mb-5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Idempotency Key (duplicate protection)</p>
          <code className="text-xs text-indigo-300 font-mono break-all">{idempotencyKey}</code>
        </div>

        {/* Order total */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 mb-5">
          <span className="text-sm text-slate-400">Amount to charge</span>
          <span className="text-xl font-bold gradient-text">{formatLKR(totalPrice)}</span>
        </div>

        {/* Payment mode selector */}
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Payment Outcome
        </p>
        <div className="space-y-2 mb-6" role="radiogroup" aria-label="Payment outcome">
          {PAYMENT_MODES.map(({ mode, label, description, icon, color, bg, border }) => (
            <label
              key={mode}
              htmlFor={`payment-mode-${mode}`}
              className={`
                flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all duration-200
                ${paymentMode === mode
                  ? `${bg} ${border} ring-1 ring-inset ${border}`
                  : 'border-white/5 bg-white/[0.02] hover:border-white/10'
                }
              `}
            >
              <input
                type="radio"
                id={`payment-mode-${mode}`}
                name="paymentMode"
                value={mode}
                checked={paymentMode === mode}
                onChange={() => setPaymentMode(mode)}
                className="sr-only"
              />
              <span className={color}>{icon}</span>
              <div className="flex-1">
                <p className={`font-semibold text-sm ${paymentMode === mode ? color : 'text-slate-300'}`}>
                  {label}
                </p>
                <p className="text-xs text-slate-500">{description}</p>
              </div>
              <div
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                  paymentMode === mode ? `border-current ${color}` : 'border-slate-600'
                }`}
              >
                {paymentMode === mode && (
                  <div className={`w-2 h-2 rounded-full ${color.replace('text-', 'bg-')}`} />
                )}
              </div>
            </label>
          ))}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 mb-4">
            <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-300">{errorMsg}</p>
          </div>
        )}

        <button
          id="process-payment-btn"
          onClick={handleProcessPayment}
          className="btn-primary w-full justify-center py-3 text-base"
        >
          <CreditCard size={16} />
          {paymentMode === 'TIMEOUT' ? 'Simulate Timeout (~12s)' : `Process Payment — ${formatLKR(totalPrice)}`}
        </button>
      </>
    );
  }

  function renderProcessingPhase() {
    const modeConfig = PAYMENT_MODES.find((m) => m.mode === paymentMode)!;
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <div className={`w-16 h-16 rounded-full ${modeConfig.bg} flex items-center justify-center`}>
          <Loader2 size={28} className={`${modeConfig.color} animate-spin`} />
        </div>
        <div className="text-center">
          <p className="font-bold text-white mb-1">
            {paymentMode === 'TIMEOUT' ? 'Simulating Timeout…' : 'Processing Payment…'}
          </p>
          <p className="text-sm text-slate-400">
            {paymentMode === 'TIMEOUT'
              ? 'Waiting for gateway response (~12 seconds)'
              : 'Communicating with payment gateway'}
          </p>
        </div>
        {paymentMode === 'TIMEOUT' && (
          <p className="text-xs text-amber-400 text-center max-w-xs">
            If the gateway times out, your reserved inventory will be automatically released.
          </p>
        )}
      </div>
    );
  }

  function renderResultPhase() {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-5">
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center ${
            resultSuccess ? 'bg-emerald-500/15' : 'bg-rose-500/15'
          }`}
          style={{ animation: 'scale-in 0.4s cubic-bezier(0.16,1,0.3,1)' }}
        >
          {resultSuccess ? (
            <CheckCircle size={40} className="text-emerald-400" />
          ) : (
            <XCircle size={40} className="text-rose-400" />
          )}
        </div>

        <div className="text-center max-w-sm">
          <h3 className="font-bold text-xl text-white mb-2">
            {resultSuccess ? 'Order Confirmed!' : 'Payment Unsuccessful'}
          </h3>
          <p className="text-sm text-slate-400 leading-relaxed">{resultMessage}</p>
        </div>

        {currentOrder && (
          <div className="w-full p-4 rounded-xl bg-white/[0.025] border border-white/5 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Order ID</span>
              <code className="text-slate-300">{currentOrder._id.slice(-12).toUpperCase()}</code>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={currentOrder.status} />
            </div>
            {currentOrder.paymentDetails?.transactionRef && (
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Transaction Ref</span>
                <code className="text-slate-300">{currentOrder.paymentDetails.transactionRef}</code>
              </div>
            )}
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Amount</span>
              <span className="text-white font-semibold">{formatLKR(currentOrder.totalAmount)}</span>
            </div>
          </div>
        )}

        <div className="flex gap-3 w-full">
          <button
            id="close-result-btn"
            onClick={() => { onClose(); if (resultSuccess) onOrderComplete(); }}
            className="btn-primary flex-1 justify-center py-2.5"
          >
            {resultSuccess ? 'View Orders' : 'Close'}
          </button>
          {!resultSuccess && (
            <button
              id="retry-checkout-btn"
              onClick={() => { setPhase('summary'); setCurrentOrder(null); setErrorMsg(''); }}
              className="btn-ghost flex-1 justify-center py-2.5"
            >
              <RotateCcw size={14} />
              Try Again
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={phase === 'summary' ? onClose : undefined}>
      <div
        className="modal-content max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 sm:p-8">
          {/* Header */}
          {phase !== 'reserving' && phase !== 'processing' && phase !== 'result' && (
            <button
              id="close-checkout-btn"
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-xl glass flex items-center justify-center text-slate-400 hover:text-white transition-colors"
              aria-label="Close checkout"
            >
              <X size={16} />
            </button>
          )}

          {phase === 'summary' && renderSummaryPhase()}
          {phase === 'reserving' && renderReservingPhase()}
          {phase === 'payment' && renderPaymentPhase()}
          {phase === 'processing' && renderProcessingPhase()}
          {phase === 'result' && renderResultPhase()}
        </div>
      </div>
    </div>
  );
}

// ─── Status Badge Helper ──────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PAID: 'badge-paid',
    PENDING_PAYMENT: 'badge-pending',
    FAILED: 'badge-failed',
    CANCELLED: 'badge-cancelled',
    REFUNDED: 'badge-refunded',
    TIMED_OUT: 'badge-timed-out',
  };
  return <span className={`badge ${map[status] || 'badge-pending'}`}>{status.replace('_', ' ')}</span>;
}
