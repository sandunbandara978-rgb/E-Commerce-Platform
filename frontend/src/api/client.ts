import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

// ─── Base Client ──────────────────────────────────────────────────────────────

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  reservedStock: number;
  category: string;
  tags: string[];
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface PaymentDetails {
  transactionRef?: string;
  outcome?: 'SUCCESS' | 'FAILURE' | 'TIMEOUT';
  paidAt?: string;
  failureReason?: string;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'TIMED_OUT';

export type PaymentMode = 'SUCCESS' | 'FAILURE' | 'TIMEOUT';

export interface Order {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  idempotencyKey: string;
  reservedUntil?: string;
  paymentDetails?: PaymentDetails;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
}

export interface ProductsResponse {
  success: boolean;
  data: Product[];
  pagination: Pagination;
}

export interface CategoriesResponse {
  success: boolean;
  data: string[];
}

export interface OrderResponse {
  success: boolean;
  message: string;
  data: Order;
}

export interface OrdersResponse {
  success: boolean;
  data: Order[];
  pagination: Pagination;
}

export interface ProductFilterParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CartItem {
  productId: string;
  quantity: number;
}

// ─── Idempotency Key Generator ─────────────────────────────────────────────────

export function generateIdempotencyKey(): string {
  return uuidv4();
}

// ─── Product API ───────────────────────────────────────────────────────────────

export const productApi = {
  getAll: async (params: ProductFilterParams = {}): Promise<ProductsResponse> => {
    const queryParams: Record<string, string | number | boolean> = {};

    if (params.search) queryParams.search = params.search;
    if (params.category && params.category !== 'all') queryParams.category = params.category;
    if (params.minPrice !== undefined) queryParams.minPrice = params.minPrice;
    if (params.maxPrice !== undefined) queryParams.maxPrice = params.maxPrice;
    if (params.inStock) queryParams.inStock = 'true';
    if (params.page) queryParams.page = params.page;
    if (params.limit) queryParams.limit = params.limit;
    if (params.sortBy) queryParams.sortBy = params.sortBy;
    if (params.sortOrder) queryParams.sortOrder = params.sortOrder;

    const { data } = await apiClient.get<ProductsResponse>('/products', { params: queryParams });
    return data;
  },

  getCategories: async (): Promise<string[]> => {
    const { data } = await apiClient.get<CategoriesResponse>('/products/categories');
    return data.data;
  },

  getById: async (id: string): Promise<Product> => {
    const { data } = await apiClient.get<{ success: boolean; data: Product }>(`/products/${id}`);
    return data.data;
  },
};

// ─── Order API ─────────────────────────────────────────────────────────────────

export const orderApi = {
  createCheckout: async (items: CartItem[], idempotencyKey: string): Promise<OrderResponse> => {
    const { data } = await apiClient.post<OrderResponse>('/orders/checkout', {
      items,
      idempotencyKey,
    });
    return data;
  },

  processPayment: async (
    orderId: string,
    paymentMode: PaymentMode,
    idempotencyKey: string
  ): Promise<OrderResponse> => {
    const { data } = await apiClient.post<OrderResponse>(
      `/orders/${orderId}/payment`,
      { paymentMode, idempotencyKey },
      { timeout: 30000 } // Extra timeout for TIMEOUT mode simulation
    );
    return data;
  },

  cancelOrder: async (orderId: string): Promise<OrderResponse> => {
    const { data } = await apiClient.post<OrderResponse>(`/orders/${orderId}/cancel`);
    return data;
  },

  getHistory: async (page = 1, limit = 20): Promise<OrdersResponse> => {
    const { data } = await apiClient.get<OrdersResponse>('/orders', {
      params: { page, limit },
    });
    return data;
  },

  getById: async (orderId: string): Promise<Order> => {
    const { data } = await apiClient.get<{ success: boolean; data: Order }>(`/orders/${orderId}`);
    return data.data;
  },
};

export default apiClient;
