import { useState } from 'react';
import {
  X,
  ShoppingCart,
  Package,
  Tag,
  Layers,
  Star,
  Plus,
  Minus,
  AlertCircle,
  CheckCircle,
  PackageSearch,
} from 'lucide-react';
import type { Product } from '../api/client';
import { useCart } from '../context/CartContext';
import { useNotification } from '../context/NotificationContext';
import { formatLKR } from '../utils/currency';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface ProductDetailModalProps {
  product: Product;
  onClose: () => void;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const { addItem, getItemQuantity } = useCart();
  const { success, warning } = useNotification();
  const [quantity, setQuantity] = useState(1);

  const cartQty = getItemQuantity(product._id);
  const maxAddable = product.stock - cartQty;
  const canAdd = maxAddable > 0;

  function handleAdd() {
    if (!canAdd) {
      warning('Max stock reached', `Only ${product.stock} units available.`);
      return;
    }
    const toAdd = Math.min(quantity, maxAddable);
    addItem(product, toAdd);
    success('Added to cart!', `${toAdd}× ${product.name}`);
    onClose();
  }

  function handleQtyChange(delta: number) {
    setQuantity((q) => Math.max(1, Math.min(q + delta, maxAddable)));
  }

  const stockStatus =
    product.stock === 0
      ? { label: 'Out of Stock', cls: 'badge-out-of-stock' }
      : product.stock <= 5
        ? { label: `Only ${product.stock} left`, cls: 'badge-low-stock' }
        : { label: `${product.stock} in stock`, cls: 'badge-in-stock' };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={product.name}>
      <div
        className="modal-content max-w-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <div className="relative">
          <button
            id="close-product-modal-btn"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full glass flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>

          {/* Product Image */}
          <div className="h-64 sm:h-80 overflow-hidden rounded-t-2xl bg-surface-700 relative">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    `https://placehold.co/700x400/1e1e35/6366f1?text=${encodeURIComponent(product.name.slice(0, 25))}`;
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <PackageSearch size={64} className="text-indigo-500/20" />
              </div>
            )}
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#15152a]/90 via-transparent to-transparent" />
          </div>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="badge bg-indigo-500/15 text-indigo-300 border-indigo-500/25 text-[11px]">
                  <Layers size={10} />
                  {product.category}
                </span>
                <span className={`badge ${stockStatus.cls}`}>
                  {product.stock > 0 ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                  {stockStatus.label}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                {product.name}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl sm:text-3xl font-bold gradient-text">
                {formatLKR(product.price)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">per unit</p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Description
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">{product.description}</p>
          </div>

          {/* Stock breakdown */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: <Package size={14} />, label: 'Available', value: product.stock, color: 'text-emerald-400' },
              { icon: <Star size={14} />, label: 'Reserved', value: product.reservedStock, color: 'text-amber-400' },
              { icon: <Layers size={14} />, label: 'Total Units', value: product.stock + product.reservedStock, color: 'text-indigo-400' },
            ].map(({ icon, label, value, color }) => (
              <div
                key={label}
                className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-center"
              >
                <div className={`flex items-center justify-center gap-1 ${color} mb-1`}>
                  {icon}
                  <span className="text-lg font-bold">{value}</span>
                </div>
                <p className="text-[10px] text-slate-500 font-medium">{label}</p>
              </div>
            ))}
          </div>

          {/* Tags */}
          {product.tags.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Tag size={11} />
                Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart */}
          {cartQty > 0 && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
              <ShoppingCart size={14} className="text-indigo-400" />
              <span className="text-xs text-indigo-300">
                You already have <strong>{cartQty}</strong> in your cart
                {maxAddable > 0 ? ` (${maxAddable} more available)` : ' — max reached'}
              </span>
            </div>
          )}

          <div className="flex items-center gap-4">
            {/* Quantity selector */}
            <div className="flex items-center gap-1 glass rounded-xl px-2 py-1 border border-white/5">
              <button
                id="qty-decrease-btn"
                onClick={() => handleQtyChange(-1)}
                disabled={quantity <= 1}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30 transition-colors rounded-lg hover:bg-white/5"
                aria-label="Decrease quantity"
              >
                <Minus size={14} />
              </button>
              <span className="w-10 text-center text-sm font-bold text-white">{quantity}</span>
              <button
                id="qty-increase-btn"
                onClick={() => handleQtyChange(1)}
                disabled={quantity >= maxAddable}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-30 transition-colors rounded-lg hover:bg-white/5"
                aria-label="Increase quantity"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Add to cart */}
            <button
              id="add-to-cart-modal-btn"
              onClick={handleAdd}
              disabled={!canAdd}
              className="btn-primary flex-1 justify-center py-3"
            >
              <ShoppingCart size={16} />
              {canAdd
                ? `Add ${quantity > 1 ? `${quantity}×` : ''} to Cart — ${formatLKR(product.price * quantity)}`
                : 'Out of Stock'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
