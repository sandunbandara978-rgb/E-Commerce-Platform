import { useState } from 'react';
import { CartProvider } from './context/CartContext';
import { NotificationProvider } from './context/NotificationContext';
import Navbar from './components/Navbar';
import ProductList from './components/ProductList';
import ProductDetailModal from './components/ProductDetailModal';
import CartPanel from './components/Cart';
import CheckoutModal from './components/CheckoutModal';
import OrderHistory from './components/OrderHistory';
import type { Product } from './api/client';

// ─── Page Types ────────────────────────────────────────────────────────────────

type Page = 'catalog' | 'orders';

// ─── Root App ─────────────────────────────────────────────────────────────────

function AppContent() {
  const [currentPage, setCurrentPage] = useState<Page>('catalog');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  function handleCheckoutComplete() {
    setCurrentPage('orders');
  }

  return (
    <div className="min-h-screen" style={{ background: '#0f0f1a' }}>
      <Navbar
        currentPage={currentPage}
        onNavigate={(page) => {
          setCurrentPage(page);
          setShowCart(false);
          setSelectedProduct(null);
          setShowCheckout(false);
        }}
        onCartOpen={() => setShowCart(true)}
      />

      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8">
        {currentPage === 'catalog' && (
          <div style={{ animation: 'fade-in 0.3s ease-out' }}>
            {/* Hero */}
            <div className="mb-8">
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
                <span className="gradient-text">Discover</span> Premium Products
              </h1>
              <p className="text-slate-400 text-sm sm:text-base">
                Search, filter, and shop with confidence — powered by atomic stock reservation.
              </p>
            </div>

            <ProductList onProductClick={(p) => setSelectedProduct(p)} />
          </div>
        )}

        {currentPage === 'orders' && (
          <div style={{ animation: 'fade-in 0.3s ease-out' }}>
            <OrderHistory />
          </div>
        )}
      </main>

      {/* Modals & Overlays */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {showCart && (
        <CartPanel
          onClose={() => setShowCart(false)}
          onCheckout={() => {
            setShowCart(false);
            setShowCheckout(true);
          }}
        />
      )}

      {showCheckout && (
        <CheckoutModal
          onClose={() => setShowCheckout(false)}
          onOrderComplete={handleCheckoutComplete}
        />
      )}
    </div>
  );
}

// ─── App with Providers ────────────────────────────────────────────────────────

export default function App() {
  return (
    <NotificationProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </NotificationProvider>
  );
}
