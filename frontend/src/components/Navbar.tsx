import { ShoppingCart, ClipboardList, Store, Zap } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLKR } from '../utils/currency';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface NavbarProps {
  currentPage: 'catalog' | 'orders';
  onNavigate: (page: 'catalog' | 'orders') => void;
  onCartOpen: () => void;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function Navbar({ currentPage, onNavigate, onCartOpen }: NavbarProps) {
  const { totalItems, totalPrice } = useCart();

  return (
    <header className="glass sticky top-0 z-30 border-b border-white/5">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6">
        <nav className="flex items-center justify-between h-16" role="navigation" aria-label="Main navigation">
          {/* Brand */}
          <button
            onClick={() => onNavigate('catalog')}
            className="flex items-center gap-2.5 group"
            id="nav-brand-btn"
            aria-label="Go to product catalog"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-600/30 flex items-center justify-center group-hover:bg-indigo-600/50 transition-colors">
              <Zap size={16} className="text-indigo-400" />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-white text-lg tracking-tight">ShopFlow</span>
              <span className="text-indigo-400 font-bold text-lg tracking-tight"> Pro</span>
            </div>
          </button>

          {/* Nav Links */}
          <div className="flex items-center gap-1">
            <button
              id="nav-catalog-btn"
              onClick={() => onNavigate('catalog')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                currentPage === 'catalog'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
              aria-current={currentPage === 'catalog' ? 'page' : undefined}
            >
              <Store size={15} />
              <span className="hidden sm:inline">Catalog</span>
            </button>

            <button
              id="nav-orders-btn"
              onClick={() => onNavigate('orders')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                currentPage === 'orders'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
              aria-current={currentPage === 'orders' ? 'page' : undefined}
            >
              <ClipboardList size={15} />
              <span className="hidden sm:inline">Orders</span>
            </button>
          </div>

          {/* Cart */}
          <button
            id="open-cart-btn"
            onClick={onCartOpen}
            className="relative flex items-center gap-2.5 glass px-4 py-2 rounded-xl border border-white/5 hover:border-indigo-500/30 transition-all group"
            aria-label={`Shopping cart, ${totalItems} items`}
          >
            <div className="relative">
              <ShoppingCart
                size={17}
                className="text-slate-400 group-hover:text-indigo-300 transition-colors"
              />
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {totalItems > 9 ? '9+' : totalItems}
                </span>
              )}
            </div>
            {totalItems > 0 && (
              <span className="hidden sm:block text-sm font-bold gradient-text">
                {formatLKR(totalPrice)}
              </span>
            )}
            {totalItems === 0 && (
              <span className="hidden sm:block text-xs text-slate-500">Cart</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
