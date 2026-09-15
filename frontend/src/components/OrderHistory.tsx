import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  Ban,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Package,
  Calendar,
  Hash,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import type { Order, OrderStatus } from '../api/client';
import { orderApi } from '../api/client';
import { useNotification } from '../context/NotificationContext';
import { formatLKR } from '../utils/currency';
import axios from 'axios';

// ─── Status Config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; icon: React.ReactNode; badgeClass: string; canCancel: boolean }
> = {
  PENDING_PAYMENT: {
    label: 'Pending Payment',
    icon: <Clock size={11} />,
    badgeClass: 'badge-pending',
    canCancel: true,
  },
  PAID: {
    label: 'Paid',
    icon: <CheckCircle size={11} />,
    badgeClass: 'badge-paid',
    canCancel: true,
  },
  FAILED: {
    label: 'Failed',
    icon: <XCircle size={11} />,
    badgeClass: 'badge-failed',
    canCancel: false,
  },
  CANCELLED: {
    label: 'Cancelled',
    icon: <Ban size={11} />,
    badgeClass: 'badge-cancelled',
    canCancel: false,
  },
  REFUNDED: {
    label: 'Refunded',
    icon: <RotateCcw size={11} />,
    badgeClass: 'badge-refunded',
    canCancel: false,
  },
  TIMED_OUT: {
    label: 'Timed Out',
    icon: <AlertCircle size={11} />,
    badgeClass: 'badge-timed-out',
    canCancel: false,
  },
};

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderStatus }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG['FAILED'];
  return (
    <span className={`badge ${config.badgeClass}`}>
      {config.icon}
      {config.label}
    </span>
  );
}

function OrderCard({
  order,
  onCancel,
  cancelling,
}: {
  order: Order;
  onCancel: (id: string) => void;
  cancelling: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const config = STATUS_CONFIG[order.status];
  const isCancelling = cancelling === order._id;
  const isPaid = order.status === 'PAID';

  const reservationExpired =
    order.reservedUntil && new Date() > new Date(order.reservedUntil);

  return (
    <div
      className="glass-card rounded-2xl overflow-hidden"
      style={{ animation: 'slide-up 0.35s cubic-bezier(0.16,1,0.3,1)' }}
    >
      {/* Status accent bar */}
      <div
        className={`h-0.5 w-full ${
          order.status === 'PAID'
            ? 'bg-emerald-500'
            : order.status === 'PENDING_PAYMENT'
              ? 'bg-amber-500'
              : order.status === 'REFUNDED'
                ? 'bg-violet-500'
                : order.status === 'FAILED' || order.status === 'TIMED_OUT'
                  ? 'bg-rose-500'
                  : 'bg-slate-600'
        }`}
      />

      <div className="p-5">
        {/* Header row */}
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Hash size={12} className="text-slate-500" />
              <code className="text-xs text-slate-400 font-mono">
                {order._id.slice(-10).toUpperCase()}
              </code>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar size={11} />
              {new Date(order.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>

          <div className="text-right">
            <p className="text-xl font-bold gradient-text">{formatLKR(order.totalAmount)}</p>
            <p className="text-xs text-slate-500">
              {order.items.reduce((s, i) => s + i.quantity, 0)} item
              {order.items.reduce((s, i) => s + i.quantity, 0) !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Reservation expiry warning */}
        {order.status === 'PENDING_PAYMENT' && order.reservedUntil && !reservationExpired && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-4">
            <Clock size={12} className="text-amber-400 shrink-0" />
            <p className="text-xs text-amber-300">
              Reserved until{' '}
              <strong>{new Date(order.reservedUntil).toLocaleTimeString()}</strong>
            </p>
          </div>
        )}

        {/* Payment details */}
        {order.paymentDetails?.transactionRef && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="text-slate-600">Ref:</span>
              <code className="text-slate-400">{order.paymentDetails.transactionRef}</code>
            </div>
            {order.paymentDetails.paidAt && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <CheckCircle size={10} className="text-emerald-400" />
                <span>Paid {new Date(order.paymentDetails.paidAt).toLocaleTimeString()}</span>
              </div>
            )}
          </div>
        )}

        {order.paymentDetails?.failureReason && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/8 border border-rose-500/15 mb-4">
            <AlertTriangle size={11} className="text-rose-400 shrink-0 mt-0.5" />
            <p className="text-xs text-rose-400">{order.paymentDetails.failureReason}</p>
          </div>
        )}

        {/* Items toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-indigo-300 transition-colors mb-3"
          id={`toggle-items-${order._id}`}
          aria-expanded={expanded}
        >
          <Package size={12} />
          {order.items.length} line item{order.items.length !== 1 ? 's' : ''}
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>

        {expanded && (
          <div className="space-y-1.5 mb-4">
            {order.items.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] border border-white/5"
              >
                <div>
                  <p className="text-xs font-medium text-slate-300">{item.name}</p>
                  <p className="text-[10px] text-slate-500">
                    {item.quantity}× @ {formatLKR(item.unitPrice)}
                  </p>
                </div>
                <span className="text-xs font-bold text-indigo-300">
                  {formatLKR(item.quantity * item.unitPrice)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Cancel / Refund */}
        {config.canCancel && (
          <div>
            {!showConfirm ? (
              <button
                id={`cancel-order-btn-${order._id}`}
                onClick={() => setShowConfirm(true)}
                disabled={isCancelling}
                className="btn-danger text-xs py-2 px-3"
              >
                <RotateCcw size={12} />
                {isPaid ? 'Request Refund' : 'Cancel Order'}
              </button>
            ) : (
              <div className="flex flex-col gap-2 p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
                <p className="text-xs text-rose-300 font-medium">
                  {isPaid
                    ? 'Confirm refund? Stock will be restored and status set to REFUNDED.'
                    : 'Confirm cancellation? Reserved inventory will be released.'}
                </p>
                <div className="flex gap-2">
                  <button
                    id={`confirm-cancel-btn-${order._id}`}
                    onClick={() => { setShowConfirm(false); onCancel(order._id); }}
                    disabled={isCancelling}
                    className="btn-danger text-xs py-1.5 px-3"
                  >
                    {isCancelling ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <CheckCircle size={12} />
                    )}
                    {isCancelling ? 'Processing…' : 'Confirm'}
                  </button>
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="btn-ghost text-xs py-1.5 px-3"
                  >
                    Keep Order
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCardSkeleton() {
  return (
    <div className="glass-card rounded-2xl p-5 space-y-3">
      <div className="flex justify-between">
        <div className="space-y-2">
          <div className="h-3 shimmer rounded-lg w-32" />
          <div className="h-3 shimmer rounded-lg w-24" />
        </div>
        <div className="h-6 shimmer rounded-lg w-20" />
      </div>
      <div className="h-3 shimmer rounded-lg w-full" />
      <div className="h-3 shimmer rounded-lg w-2/3" />
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function OrderHistory() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const { success, error: notifyError } = useNotification();

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await orderApi.getHistory(1, 50);
      setOrders(response.data);
    } catch {
      setError('Failed to load order history. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleCancel(orderId: string) {
    setCancelling(orderId);
    try {
      const response = await orderApi.cancelOrder(orderId);
      const updatedOrder = response.data;
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updatedOrder : o)));

      if (updatedOrder.status === 'REFUNDED') {
        success('Refund processed!', 'Stock has been restored. Status: REFUNDED.');
      } else {
        success('Order cancelled', 'Reserved inventory has been released.');
      }
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || 'Cancellation failed.'
        : 'An unexpected error occurred.';
      notifyError('Action failed', message);
    } finally {
      setCancelling(null);
    }
  }

  const statusOptions: (OrderStatus | 'ALL')[] = [
    'ALL',
    'PENDING_PAYMENT',
    'PAID',
    'FAILED',
    'CANCELLED',
    'REFUNDED',
    'TIMED_OUT',
  ];

  const filteredOrders =
    filterStatus === 'ALL' ? orders : orders.filter((o) => o.status === filterStatus);

  const statusCounts = orders.reduce(
    (acc, o) => { acc[o.status] = (acc[o.status] || 0) + 1; return acc; },
    {} as Record<string, number>
  );

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center">
            <ClipboardList size={20} className="text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Order History</h1>
            <p className="text-sm text-slate-400">
              {loading ? 'Loading…' : `${orders.length} total order${orders.length !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
        <button
          id="refresh-orders-btn"
          onClick={fetchOrders}
          disabled={loading}
          className="btn-ghost text-xs"
          aria-label="Refresh orders"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      {!loading && orders.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-6">
          {(['PAID', 'PENDING_PAYMENT', 'FAILED', 'CANCELLED', 'REFUNDED', 'TIMED_OUT'] as OrderStatus[]).map(
            (status) => (
              <div
                key={status}
                className="glass-card rounded-xl p-2.5 text-center cursor-pointer"
                onClick={() => setFilterStatus(filterStatus === status ? 'ALL' : status)}
                style={{ opacity: filterStatus !== 'ALL' && filterStatus !== status ? 0.4 : 1 }}
              >
                <p className="text-lg font-bold text-white">{statusCounts[status] || 0}</p>
                <span className={`badge ${STATUS_CONFIG[status].badgeClass} text-[9px]`}>
                  {STATUS_CONFIG[status].icon}
                  {STATUS_CONFIG[status].label.split(' ')[0]}
                </span>
              </div>
            )
          )}
        </div>
      )}

      {/* Status filter */}
      {!loading && orders.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {statusOptions.map((s) => (
            <button
              key={s}
              id={`filter-status-${s}`}
              onClick={() => setFilterStatus(s)}
              className={`
                text-xs px-3 py-1.5 rounded-xl font-semibold transition-all
                ${filterStatus === s
                  ? 'bg-indigo-600 text-white'
                  : 'btn-ghost text-slate-400'
                }
              `}
            >
              {s === 'ALL' ? 'All Orders' : s.replace('_', ' ')}
              {s !== 'ALL' && statusCounts[s] ? (
                <span className="ml-1.5 opacity-70">({statusCounts[s]})</span>
              ) : null}
            </button>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 mb-6">
          <AlertCircle size={18} className="text-rose-400 shrink-0" />
          <p className="text-sm text-rose-300">{error}</p>
          <button onClick={fetchOrders} className="ml-auto btn-ghost text-xs">
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* Orders */}
      <div className="space-y-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <OrderCardSkeleton key={i} />)
          : filteredOrders.map((order) => (
              <OrderCard
                key={order._id}
                order={order}
                onCancel={handleCancel}
                cancelling={cancelling}
              />
            ))}
      </div>

      {/* Empty state */}
      {!loading && filteredOrders.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <ClipboardList size={56} className="text-indigo-500/25 mb-4" />
          <h3 className="text-lg font-bold text-slate-300 mb-2">
            {filterStatus === 'ALL' ? 'No orders yet' : `No ${filterStatus.replace('_', ' ')} orders`}
          </h3>
          <p className="text-sm text-slate-500">
            {filterStatus === 'ALL'
              ? 'Start shopping to see your orders here.'
              : 'Try selecting a different status filter.'}
          </p>
          {filterStatus !== 'ALL' && (
            <button onClick={() => setFilterStatus('ALL')} className="btn-ghost mt-4 text-sm">
              Show all orders
            </button>
          )}
        </div>
      )}
    </div>
  );
}
