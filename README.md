<<<<<<< HEAD
# Section 02 — E-Commerce Checkout & Payment System

A production-ready full-stack e-commerce platform featuring:
- **Atomic stock reservation** via MongoDB multi-document transactions
- **Idempotent payment gateway** with SUCCESS / FAILURE / TIMEOUT simulation
- **Automatic reservation expiry** via background cron worker
- **Full order lifecycle** with cancellation and stock-restoring refunds

## Tech Stack

| Layer      | Technology                                               |
|------------|----------------------------------------------------------|
| Backend    | Node.js · Express · TypeScript · Mongoose (MongoDB)      |
| Frontend   | React 18 · Vite · TypeScript · Tailwind CSS v4 · Lucide  |
| Database   | MongoDB (replica set for ACID transactions)              |

---

## Prerequisites

- **Node.js** ≥ 18.x
- **MongoDB** ≥ 5.0 running as a **replica set** (required for multi-document transactions)
- **npm** ≥ 9.x

---

## 1. MongoDB Replica Set Setup (Local)

> **IMPORTANT**: MongoDB transactions require a replica set. Skip this if using MongoDB Atlas (M10+ cluster).

```powershell
# 1. Create data directory
mkdir C:\data\rs0

# 2. Start mongod with replica set
mongod --replSet rs0 --dbpath C:\data\rs0 --port 27017

# 3. In a new terminal, initialize the replica set
mongosh
> rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })
> rs.status()   # Confirm PRIMARY status
```

---

## 2. Backend Setup

```powershell
cd backend

# Install dependencies
npm install

# Configure environment
copy .env.example .env
# Edit .env with your MONGODB_URI if needed

# Seed the database with 22 demo products
npm run seed

# Start the development server
npm run dev
# ✅ API running at http://localhost:5000
```

### Backend Environment Variables (`.env`)

| Variable                     | Default                                           | Description                          |
|------------------------------|---------------------------------------------------|--------------------------------------|
| `MONGODB_URI`                | `mongodb://127.0.0.1:27017/ecommerce?replicaSet=rs0` | MongoDB connection string          |
| `PORT`                       | `5000`                                            | Express server port                  |
| `NODE_ENV`                   | `development`                                     | Environment mode                     |
| `CORS_ORIGINS`               | `http://localhost:5173`                           | Comma-separated allowed origins      |
| `RESERVATION_EXPIRY_MINUTES` | `5`                                               | Minutes before reservation expires   |
| `CLEANUP_INTERVAL_SECONDS`   | `60`                                              | Background worker frequency          |
| `PAYMENT_TIMEOUT_MS`         | `12000`                                           | Simulated timeout latency (ms)       |

---

## 3. Frontend Setup

```powershell
cd frontend

# Install dependencies (already done during scaffolding)
npm install

# Configure environment
copy .env.example .env

# Start development server
npm run dev
# ✅ App running at http://localhost:5173
```

### Frontend Environment Variables (`.env`)

| Variable            | Default                        | Description          |
|---------------------|--------------------------------|----------------------|
| `VITE_API_BASE_URL` | `http://localhost:5000/api`    | Backend API base URL |

---

## 4. API Reference

### Products

| Method | Endpoint                  | Description                                    |
|--------|---------------------------|------------------------------------------------|
| GET    | `/api/products`           | List products (search, filter, paginate)       |
| GET    | `/api/products/categories`| Get distinct category list                     |
| GET    | `/api/products/:id`       | Get single product detail                      |

**Query parameters for `GET /api/products`:**
- `search` — Full-text search across name + description
- `category` — Filter by category name
- `minPrice` / `maxPrice` — Price range filter (`$gte` / `$lte`)
- `inStock=true` — Only show items with `stock > 0`
- `page` / `limit` — Pagination
- `sortBy` — `price`, `name`, `createdAt`, `stock`
- `sortOrder` — `asc` / `desc`

### Orders

| Method | Endpoint                    | Description                                        |
|--------|-----------------------------|----------------------------------------------------|
| POST   | `/api/orders/checkout`      | Create checkout session (reserve inventory)        |
| POST   | `/api/orders/:id/payment`   | Process mock payment (SUCCESS/FAILURE/TIMEOUT)     |
| POST   | `/api/orders/:id/cancel`    | Cancel order / request refund with stock rollback  |
| GET    | `/api/orders`               | Get order history                                  |
| GET    | `/api/orders/:id`           | Get single order                                   |

**`POST /api/orders/checkout` body:**
```json
{
  "items": [{ "productId": "<id>", "quantity": 2 }],
  "idempotencyKey": "<uuid-v4>"
}
```

**`POST /api/orders/:id/payment` body:**
```json
{
  "paymentMode": "SUCCESS",
  "idempotencyKey": "<same-uuid-used-at-checkout>"
}
```

---

## 5. Key Technical Decisions

### Atomic Stock Reservation
Checkout uses `session.withTransaction()` to atomically:
1. Fetch each product (within the session)
2. Apply a conditional `findOneAndUpdate` with `{ stock: { $gte: quantity } }` — this is the **optimistic concurrency guard** that prevents overselling in concurrent checkouts
3. Decrement `stock`, increment `reservedStock`
4. Create the `Order` document — all in one atomic commit

### Idempotency Protection
- Each checkout session is issued a UUID v4 `idempotencyKey` on the frontend
- The `Order` collection has a **unique sparse index** on `idempotencyKey`
- Subsequent calls with the same key return the existing order immediately
- Payment processing additionally verifies the key matches before proceeding

### Reservation Expiry
- Every `PENDING_PAYMENT` order has a `reservedUntil` timestamp
- A `node-cron` worker queries `{ status: 'PENDING_PAYMENT', reservedUntil: { $lte: now } }` every 60 seconds
- Each expired order is wrapped in its own `session.withTransaction()` to atomically restore stock and mark the order `TIMED_OUT`

### Payment Transitions
| Mode    | Order Status | Stock Effect                              |
|---------|-------------|-------------------------------------------|
| SUCCESS | `PAID`       | `reservedStock -= qty` (permanently deducted) |
| FAILURE | `FAILED`     | `stock += qty`, `reservedStock -= qty`    |
| TIMEOUT | `TIMED_OUT`  | `stock += qty`, `reservedStock -= qty`    |

### Refunds
- `PAID` orders: stock was permanently deducted → `stock += qty` on refund
- `PENDING_PAYMENT` orders: stock is in `reservedStock` → `stock += qty`, `reservedStock -= qty`

---

## 6. Project Structure

```
task-02/
├── backend/
│   ├── src/
│   │   ├── config/db.ts              # Mongoose connection + session factory
│   │   ├── models/
│   │   │   ├── Product.ts            # Product schema (text index, compound index)
│   │   │   └── Order.ts              # Order schema (unique sparse idempotency index)
│   │   ├── controllers/
│   │   │   ├── productController.ts  # Search, filter, detail endpoints
│   │   │   └── orderController.ts    # Checkout, payment, cancel, history
│   │   ├── routes/
│   │   │   ├── products.ts
│   │   │   └── orders.ts
│   │   ├── middleware/errorHandler.ts
│   │   ├── services/
│   │   │   └── reservationCleanup.ts # Background cron worker
│   │   ├── scripts/seed.ts           # 22-product demo seed
│   │   └── server.ts                 # Express app entry point
│   ├── .env / .env.example
│   ├── package.json
│   └── tsconfig.json
└── frontend/
    ├── src/
    │   ├── api/client.ts             # Typed Axios client + idempotency key generator
    │   ├── context/
    │   │   ├── CartContext.tsx        # LocalStorage-persisted cart
    │   │   └── NotificationContext.tsx # Toast notification system
    │   ├── components/
    │   │   ├── Navbar.tsx             # Sticky nav with cart badge
    │   │   ├── ProductList.tsx        # Catalog with search/filter/pagination
    │   │   ├── ProductDetailModal.tsx # Product detail modal
    │   │   ├── Cart.tsx               # Slide-over cart panel
    │   │   ├── CheckoutModal.tsx      # Multi-phase checkout + payment simulator
    │   │   └── OrderHistory.tsx       # Order list with cancel/refund
    │   ├── App.tsx                    # Root app + routing
    │   └── main.tsx
    ├── index.html
    ├── vite.config.ts
    └── .env / .env.example
```

---

## 7. Production Build

```powershell
# Backend
cd backend
npm run build
node dist/server.js

# Frontend
cd frontend
npm run build
# Serve the dist/ folder with nginx, Vercel, Netlify, etc.
```

### Production Environment Notes
- Use a **MongoDB Atlas M10+ cluster** (transactions supported out-of-the-box)
- Set `NODE_ENV=production` to suppress stack traces in API error responses
- Set `CORS_ORIGINS` to your frontend production domain
- Set `VITE_API_BASE_URL` to your backend production URL before building the frontend
=======
# E-Commerce-Platform
Production-ready E-Commerce Checkout &amp; Payment System featuring atomic MongoDB stock reservations, mock payment flows (success/failure/timeout), idempotency protection, and post-purchase order history &amp; refunds
>>>>>>> 7df70ac9e620fa6d1c3e4a77eed61fc89c8e7ca7
