
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  PackageSearch,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { Product } from '../api/client';
import { formatLKR } from '../utils/currency';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface CartPanelProps {
  onClose: () => void;
  onCheckout: () => void;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function CartPanel({ onClose, onCheckout }: CartPanelProps) {
  const { items, totalItems, totalPrice, removeItem, updateQuantity } = useCart();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <div
        className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 flex flex-col"
        style={{
          background: '#15152a',
          borderLeft: '1px solid rgba(99,102,241,0.15)',
          animation: 'slide-right 0.35s cubic-bezier(0.16,1,0.3,1)',
        }}
        role="dialog"
        aria-label="Shopping cart"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-indigo-400" />
            <h2 className="font-bold text-white">Your Cart</h2>
            {totalItems > 0 && (
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </div>
          <button
            id="close-cart-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-xl glass flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            aria-label="Close cart"
          >
            <X size={16} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <PackageSearch size={48} className="text-indigo-500/25 mb-4" />
              <p className="text-slate-400 font-medium mb-1">Your cart is empty</p>
              <p className="text-sm text-slate-600">Add some products to get started</p>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <CartItemRow
                key={product._id}
                product={product}
                quantity={quantity}
                onRemove={() => removeItem(product._id)}
                onQtyChange={(q) => updateQuantity(product._id, q)}
              />
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-white/5 space-y-4 shrink-0">
            {/* Subtotal */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Subtotal ({totalItems} item{totalItems !== 1 ? 's' : ''})</span>
                <span className="text-white font-semibold">{formatLKR(totalPrice)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Shipping</span>
                <span className="text-emerald-400 font-medium">Free</span>
              </div>
              <hr className="divider" />
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Total</span>
                <span className="text-xl font-bold gradient-text">{formatLKR(totalPrice)}</span>
              </div>
            </div>

            <button
              id="proceed-to-checkout-btn"
              onClick={() => { onClose(); onCheckout(); }}
              className="btn-primary w-full justify-center py-3 text-base"
            >
              Proceed to Checkout
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Cart Item Row ──────────────────────────────────────────────────────────────

function CartItemRow({
  product,
  quantity,
  onRemove,
  onQtyChange,
}: {
  product: Product;
  quantity: number;
  onRemove: () => void;
  onQtyChange: (q: number) => void;
}) {
  return (
    <div className="flex gap-3 p-3 rounded-xl border border-white/5 bg-white/[0.02] hover:border-indigo-500/20 transition-colors">
      {/* Thumbnail */}
      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-surface-700">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                `https://placehold.co/64x64/1e1e35/6366f1?text=?`;
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <PackageSearch size={20} className="text-indigo-500/30" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-200 line-clamp-1">{product.name}</p>
        <p className="text-xs text-slate-500 mt-0.5">{formatLKR(product.price)} each</p>

        <div className="flex items-center justify-between mt-2">
          {/* Qty controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onQtyChange(quantity - 1)}
              className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus size={11} />
            </button>
            <span className="w-6 text-center text-sm font-bold text-white">{quantity}</span>
            <button
              onClick={() => onQtyChange(quantity + 1)}
              disabled={quantity >= product.stock}
              className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
              aria-label="Increase quantity"
            >
              <Plus size={11} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-indigo-300">
              {formatLKR(product.price * quantity)}
            </span>
            <button
              onClick={onRemove}
              className="w-6 h-6 rounded-lg hover:bg-rose-500/15 flex items-center justify-center text-slate-500 hover:text-rose-400 transition-colors"
              aria-label={`Remove ${product.name}`}
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
