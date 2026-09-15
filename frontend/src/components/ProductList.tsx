import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  SlidersHorizontal,
  X,
  ShoppingCart,
  Tag,
  ChevronDown,
  RefreshCw,
  AlertCircle,
  PackageSearch,
  Sparkles,
} from 'lucide-react';
import type { Product, ProductFilterParams } from '../api/client';
import { productApi } from '../api/client';
import { useCart } from '../context/CartContext';
import { useNotification } from '../context/NotificationContext';
import { formatLKR } from '../utils/currency';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface ProductListProps {
  onProductClick: (product: Product) => void;
}

// ─── Sub-Components ────────────────────────────────────────────────────────────

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <span className="badge badge-out-of-stock">Out of Stock</span>;
  if (stock <= 5) return <span className="badge badge-low-stock">Only {stock} left</span>;
  return <span className="badge badge-in-stock">In Stock</span>;
}

function ProductCard({
  product,
  onDetailsClick,
}: {
  product: Product;
  onDetailsClick: (p: Product) => void;
}) {
  const { addItem, getItemQuantity, isInCart } = useCart();
  const { success, warning } = useNotification();
  const inCart = isInCart(product._id);
  const cartQty = getItemQuantity(product._id);
  const canAdd = product.stock > 0 && cartQty < product.stock;

  function handleAddToCart(e: React.MouseEvent) {
    e.stopPropagation();
    if (!canAdd) {
      warning('Cannot add more', `Max available: ${product.stock}`);
      return;
    }
    addItem(product, 1);
    success('Added to cart', product.name);
  }

  return (
    <div
      className="glass-card rounded-2xl overflow-hidden cursor-pointer group flex flex-col"
      onClick={() => onDetailsClick(product)}
      role="article"
      aria-label={`${product.name} - ${formatLKR(product.price)}`}
    >
      {/* Image */}
      <div className="relative overflow-hidden h-52 bg-surface-700 shrink-0">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                `https://placehold.co/500x300/1e1e35/6366f1?text=${encodeURIComponent(product.name.slice(0, 20))}`;
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <PackageSearch size={48} className="text-indigo-500/30" />
          </div>
        )}

        {/* Category pill */}
        <div className="absolute top-3 left-3">
          <span className="badge bg-black/50 text-white border-white/10 backdrop-blur-sm text-[10px]">
            <Tag size={9} />
            {product.category}
          </span>
        </div>

        {/* In-cart indicator */}
        {inCart && (
          <div className="absolute top-3 right-3">
            <span className="badge bg-indigo-600/80 text-white border-indigo-400/30 backdrop-blur-sm text-[10px]">
              <ShoppingCart size={9} />
              {cartQty} in cart
            </span>
          </div>
        )}

        {/* Out-of-stock overlay */}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-white/80 font-bold text-sm tracking-widest uppercase">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1 gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-sm text-slate-100 line-clamp-2 leading-snug group-hover:text-indigo-300 transition-colors">
            {product.name}
          </h3>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Tags */}
        {product.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {product.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <span className="text-lg font-bold gradient-text">{formatLKR(product.price)}</span>
            <div className="mt-0.5">
              <StockBadge stock={product.stock} />
            </div>
          </div>
          <button
            id={`add-to-cart-${product._id}`}
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className="btn-primary text-xs px-3 py-2 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart size={13} />
            {inCart ? 'Add More' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      <div className="h-52 shimmer bg-surface-700" />
      <div className="p-4 flex flex-col gap-3">
        <div className="h-4 shimmer rounded-lg w-3/4" />
        <div className="h-3 shimmer rounded-lg w-full" />
        <div className="h-3 shimmer rounded-lg w-2/3" />
        <div className="flex justify-between items-center pt-1">
          <div className="h-6 shimmer rounded-lg w-16" />
          <div className="h-8 shimmer rounded-xl w-20" />
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function ProductList({ onProductClick }: ProductListProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minPrice, setMinPrice] = useState<number | undefined>(undefined);
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder] = useState<'asc' | 'desc'>('desc');
  const [priceInput, setPriceInput] = useState({ min: '', max: '' });

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search input
  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 450);
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [searchQuery]);

  // Fetch categories once
  useEffect(() => {
    productApi.getCategories().then(setCategories).catch(console.error);
  }, []);

  // Fetch products on filter/page change
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: ProductFilterParams = {
        search: debouncedSearch || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        minPrice,
        maxPrice,
        inStock: inStockOnly || undefined,
        page: currentPage,
        limit: 12,
        sortBy,
        sortOrder,
      };

      const response = await productApi.getAll(params);
      setProducts(response.data);
      setTotalPages(response.pagination.totalPages);
      setTotalCount(response.pagination.total);
    } catch (err) {
      setError('Failed to load products. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, selectedCategory, minPrice, maxPrice, inStockOnly, currentPage, sortBy, sortOrder]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function handlePriceApply() {
    setMinPrice(priceInput.min ? parseFloat(priceInput.min) : undefined);
    setMaxPrice(priceInput.max ? parseFloat(priceInput.max) : undefined);
    setCurrentPage(1);
  }

  function handleReset() {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedCategory('all');
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setInStockOnly(false);
    setPriceInput({ min: '', max: '' });
    setSortBy('createdAt');
    setCurrentPage(1);
  }

  const hasActiveFilters =
    debouncedSearch || selectedCategory !== 'all' || minPrice || maxPrice || inStockOnly;

  return (
    <div className="flex gap-6 h-full">
      {/* ── Filter Sidebar ───────────────────────────────────────────────────── */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-72 glass border-r border-white/5 
          transform transition-transform duration-300 ease-out overflow-y-auto pt-20 pb-8 px-5
          lg:static lg:translate-x-0 lg:z-auto lg:pt-0 lg:pb-0 lg:h-fit lg:shrink-0
          ${showFilters ? 'translate-x-0' : '-translate-x-full'}
        `}
        aria-label="Product filters"
      >
        {/* Mobile close */}
        <button
          className="lg:hidden absolute top-4 right-4 text-slate-400 hover:text-white"
          onClick={() => setShowFilters(false)}
          aria-label="Close filters"
        >
          <X size={20} />
        </button>

        <div className="sticky top-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-200 uppercase tracking-wider">Filters</h2>
            {hasActiveFilters && (
              <button
                onClick={handleReset}
                className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
                id="reset-filters-btn"
              >
                <RefreshCw size={11} />
                Reset all
              </button>
            )}
          </div>

          {/* Category */}
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Category
            </p>
            <div className="flex flex-col gap-1.5">
              {['all', ...categories].map((cat) => (
                <button
                  key={cat}
                  id={`category-filter-${cat}`}
                  onClick={() => { setSelectedCategory(cat); setCurrentPage(1); }}
                  className={`
                    text-left px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
                    ${selectedCategory === cat
                      ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                    }
                  `}
                >
                  {cat === 'all' ? '✦ All Categories' : cat}
                </button>
              ))}
            </div>
          </div>

          <hr className="divider" />

          {/* Price Range */}
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Price Range
            </p>
            <div className="flex gap-2 mb-3">
              <div className="flex-1">
                <label className="text-[10px] text-slate-500 mb-1 block">Min (Rs.)</label>
                <input
                  type="number"
                  id="price-min-input"
                  className="input text-sm py-2 px-3"
                  placeholder="0"
                  value={priceInput.min}
                  min={0}
                  onChange={(e) => setPriceInput((p) => ({ ...p, min: e.target.value }))}
                />
              </div>
              <div className="flex-1">
                <label className="text-[10px] text-slate-500 mb-1 block">Max (Rs.)</label>
                <input
                  type="number"
                  id="price-max-input"
                  className="input text-sm py-2 px-3"
                  placeholder="∞"
                  value={priceInput.max}
                  min={0}
                  onChange={(e) => setPriceInput((p) => ({ ...p, max: e.target.value }))}
                />
              </div>
            </div>
            <button
              id="apply-price-filter-btn"
              onClick={handlePriceApply}
              className="w-full btn-ghost text-xs py-2 justify-center"
            >
              Apply Price Filter
            </button>
          </div>

          <hr className="divider" />

          {/* In Stock Toggle */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">In Stock Only</span>
            <button
              id="in-stock-toggle"
              role="switch"
              aria-checked={inStockOnly}
              onClick={() => { setInStockOnly((v) => !v); setCurrentPage(1); }}
              className={`
                relative w-11 h-6 rounded-full transition-colors duration-300
                ${inStockOnly ? 'bg-indigo-600' : 'bg-white/10'}
              `}
            >
              <span
                className={`
                  absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-300
                  ${inStockOnly ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          <hr className="divider" />

          {/* Sort */}
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Sort By
            </p>
            <div className="relative">
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                className="input text-sm py-2 appearance-none pr-8 cursor-pointer"
              >
                <option value="createdAt">Newest First</option>
                <option value="price">Price: Low → High</option>
                <option value="name">Name A–Z</option>
                <option value="stock">Most In Stock</option>
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────────────────────────────────────── */}
      <main className="flex-1 min-w-0">
        {/* Search + toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              id="product-search-input"
              type="text"
              placeholder="Search products by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10 py-2.5"
              aria-label="Search products"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            id="toggle-filters-btn"
            onClick={() => setShowFilters((v) => !v)}
            className="lg:hidden btn-ghost shrink-0 relative"
            aria-label="Toggle filters"
          >
            <SlidersHorizontal size={15} />
            Filters
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-indigo-500" />
            )}
          </button>
        </div>

        {/* Results count */}
        {!loading && (
          <div className="flex items-center gap-2 mb-5 text-sm text-slate-400">
            <Sparkles size={13} className="text-indigo-400" />
            <span>
              <span className="text-white font-semibold">{totalCount}</span> product
              {totalCount !== 1 ? 's' : ''} found
              {hasActiveFilters && (
                <span className="text-indigo-400"> (filtered)</span>
              )}
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 mb-6">
            <AlertCircle size={18} className="text-rose-400 shrink-0" />
            <p className="text-sm text-rose-300">{error}</p>
            <button
              onClick={fetchProducts}
              className="ml-auto btn-ghost text-xs text-rose-400 border-rose-500/30"
            >
              <RefreshCw size={13} />
              Retry
            </button>
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {loading
            ? Array.from({ length: 12 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onDetailsClick={onProductClick}
                />
              ))}
        </div>

        {/* Empty state */}
        {!loading && products.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <PackageSearch size={56} className="text-indigo-500/30 mb-4" />
            <h3 className="text-lg font-bold text-slate-300 mb-2">No products found</h3>
            <p className="text-sm text-slate-500 max-w-sm">
              Try adjusting your search or filter criteria to find what you're looking for.
            </p>
            <button onClick={handleReset} className="btn-ghost mt-6">
              <RefreshCw size={14} />
              Clear all filters
            </button>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="btn-ghost text-xs px-3 py-2 disabled:opacity-30"
              id="prev-page-btn"
            >
              ← Prev
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pg =
                totalPages <= 5
                  ? i + 1
                  : currentPage <= 3
                    ? i + 1
                    : currentPage >= totalPages - 2
                      ? totalPages - 4 + i
                      : currentPage - 2 + i;
              return (
                <button
                  key={pg}
                  onClick={() => setCurrentPage(pg)}
                  id={`page-btn-${pg}`}
                  className={`w-9 h-9 rounded-xl text-sm font-semibold transition-all ${
                    pg === currentPage
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                      : 'btn-ghost'
                  }`}
                >
                  {pg}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="btn-ghost text-xs px-3 py-2 disabled:opacity-30"
              id="next-page-btn"
            >
              Next →
            </button>
          </div>
        )}
      </main>

      {/* Mobile filter backdrop */}
      {showFilters && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
          onClick={() => setShowFilters(false)}
        />
      )}
    </div>
  );
}
