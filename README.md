# Digital Store — Headless Backend & REST API

A pure backend/API-only e-commerce engine built with **Next.js 14 (App Router Route Handlers)**, **Prisma ORM + SQLite**, **JWT & NextAuth Authentication**, **Dynamic Role-Based Access Control (RBAC)**, **Server-Side 80mm Thermal PDF Receipts**, and **WhatsApp Order Notifications** — with **zero frontend UI/CSS dependencies**.

---

## Project Structure

```text
digital-store-backend/
├── prisma/
│   ├── schema.prisma          # 7 SQL models: User, RolePermission, Category, Product, Order, OrderItem, Setting
│   └── seed.js                # Seeds Owner user, RBAC defaults, store settings, 3 categories, 6 products
├── src/
│   ├── middleware.js          # Headless CORS + OPTIONS preflight handler
│   ├── lib/
│   │   ├── prisma.js          # Singleton PrismaClient
│   │   ├── jwt.js             # Zero-dependency HS256 Bearer JWT signer & verifier
│   │   ├── auth.js            # Credentials verifier + NextAuth configuration
│   │   ├── apiAuth.js         # Unified Bearer JWT / Cookie / NextAuth session + live DB RBAC guard
│   │   ├── permissions.js     # RBAC permission constants, defaults & normalizer
│   │   ├── rolePermissionsStore.js # Live SQL permission loader
│   │   ├── receiptPdf.js      # Server-side 80mm compact restaurant-style PDF & JSON receipt builder
│   │   └── whatsapp.js        # WhatsApp summary formatter, wa.me link builder & webhook dispatcher
│   └── app/
│       ├── route.js           # GET / -> JSON API manifest
│       └── api/
│           ├── route.js                       # GET /api -> Health & endpoint directory
│           ├── auth/
│           │   ├── login/route.js             # POST /api/auth/login (Bearer JWT + HttpOnly cookie)
│           │   ├── logout/route.js            # POST /api/auth/logout
│           │   ├── me/route.js                # GET /api/auth/me
│           │   └── [...nextauth]/route.js     # GET|POST /api/auth/* (NextAuth)
│           ├── stats/route.js                 # GET /api/stats (Store & order metrics)
│           ├── categories/
│           │   ├── route.js                   # GET / POST categories (EN/AR/FR)
│           │   └── [id]/route.js              # GET / PUT / DELETE category
│           ├── products/
│           │   ├── route.js                   # GET (search & filter) / POST products (EN/AR/FR)
│           │   └── [id]/route.js              # GET / PUT (price, qty, details) / DELETE product
│           ├── orders/
│           │   ├── route.js                   # GET orders / POST public checkout
│           │   └── [id]/
│           │       ├── route.js               # GET order / PUT status (auto stock restore/re-reserve)
│           │       ├── receipt/route.js       # GET 80mm PDF receipt (?download=1 or ?format=json)
│           │       └── whatsapp/route.js      # GET WhatsApp summary / POST re-dispatch webhook
│           ├── users/
│           │   ├── route.js                   # GET / POST staff users (CO_OWNER, EMPLOYEE)
│           │   └── [id]/route.js              # GET / PUT / DELETE staff user
│           ├── roles/route.js                 # GET / PUT dynamic RBAC permission matrix
│           └── settings/route.js              # GET / PUT store & WhatsApp destination settings
├── .env
├── .env.example
├── jsconfig.json
├── next.config.mjs
└── package.json
```

---

## Quick Start

```bash
# 1. Install dependencies (auto-runs prisma generate)
npm install

# 2. Push SQL schema and seed initial data
npm run db:setup

# 3. Start the API server on http://localhost:3000
npm run dev
```

### Default Seeded Owner Credentials
- **Email**: `rayanzr44@gmail.com`
- **Password**: `z3ta2006`
- **Role**: `OWNER` (full permissions)

---

## Authentication

Headless clients (custom frontends, mobile apps, Postman, `curl`) can authenticate directly via JSON:

### 1. Login (`POST /api/auth/login`)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rayanzr44@gmail.com","password":"z3ta2006"}'
```
Returns:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 604800,
  "expiresAt": "2026-12-17T15:00:00.000Z",
  "user": {
    "id": "...",
    "name": "Admin",
    "email": "rayanzr44@gmail.com",
    "role": "OWNER",
    "permissions": ["VIEW_DASHBOARD", "..."]
  }
}
```

Pass `Authorization: Bearer <token>` on protected requests (an HttpOnly `api_token` cookie is also set automatically for browser clients).

---

## Role-Based Access Control (RBAC)

- **Roles**: `OWNER` (immutable full access), `CO_OWNER`, `EMPLOYEE`
- **Permissions**:
  - `VIEW_DASHBOARD`
  - `VIEW_CATEGORIES`, `MANAGE_CATEGORIES`
  - `VIEW_PRODUCTS`, `MANAGE_PRODUCTS`
  - `VIEW_ORDERS`, `MANAGE_ORDERS`
  - `VIEW_SETTINGS`, `MANAGE_SETTINGS`
  - `MANAGE_USERS`
- The `OWNER` can dynamically customize `CO_OWNER` and `EMPLOYEE` permissions at runtime via `PUT /api/roles`:
```json
{
  "roles": {
    "CO_OWNER": ["VIEW_DASHBOARD", "MANAGE_CATEGORIES", "MANAGE_PRODUCTS", "MANAGE_ORDERS", "MANAGE_SETTINGS"],
    "EMPLOYEE": ["VIEW_DASHBOARD", "VIEW_CATEGORIES", "VIEW_PRODUCTS", "VIEW_ORDERS"]
  }
}
```

---

## REST API Endpoints Summary

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` or `/api` | Public | Health check & full JSON API manifest |
| `POST` | `/api/auth/login` | Public | Authenticate with `{ email, password }`, receive Bearer JWT |
| `POST` | `/api/auth/logout` | Public | Clear `api_token` session cookie |
| `GET` | `/api/auth/me` | Authenticated | Current user profile & live SQL permissions |
| `GET` | `/api/stats` | `VIEW_DASHBOARD` | Inventory & order statistics |
| `GET` | `/api/categories` | Public | List all categories (EN/AR/FR) with product counts |
| `POST` | `/api/categories` | `MANAGE_CATEGORIES` | Create a trilingual category |
| `GET` | `/api/categories/:id` | Public | Get category details & products |
| `PUT` | `/api/categories/:id` | `MANAGE_CATEGORIES` | Update category fields |
| `DELETE` | `/api/categories/:id` | `MANAGE_CATEGORIES` | Delete category |
| `GET` | `/api/products` | Public | List products (`?categoryId=` & `?search=` in EN/AR/FR) |
| `POST` | `/api/products` | `MANAGE_PRODUCTS` | Create product with price, stock quantity & translations |
| `GET` | `/api/products/:id` | Public | Get single product |
| `PUT` | `/api/products/:id` | `MANAGE_PRODUCTS` | Update product price, quantity, category, or text |
| `DELETE` | `/api/products/:id` | `MANAGE_PRODUCTS` | Delete product |
| `POST` | `/api/orders` | Public | Place order, decrement stock, compile WhatsApp & receipt URLs |
| `GET` | `/api/orders` | `VIEW_ORDERS` | List orders (optional `?status=PENDING\|COMPLETED\|CANCELLED`) |
| `GET` | `/api/orders/:id` | `VIEW_ORDERS` | Get order details with line items |
| `PUT` | `/api/orders/:id` | `MANAGE_ORDERS` | Update order status (restores/re-reserves stock automatically) |
| `GET` | `/api/orders/:id/receipt` | Public (by CUID) | Stream 80mm thermal PDF receipt (`?download=1` or `?format=json`) |
| `GET` | `/api/orders/:id/whatsapp` | `VIEW_ORDERS` | Get compiled WhatsApp summary & `wa.me` link |
| `POST` | `/api/orders/:id/whatsapp` | `MANAGE_ORDERS` | Re-dispatch order payload to configured WhatsApp webhook |
| `GET` | `/api/settings` | Public / Staff | Public subset (`store_name`, `currency`) or full admin settings |
| `PUT` | `/api/settings` | `MANAGE_SETTINGS` | Configure `whatsapp_number`, `whatsapp_webhook_url`, `store_name`, `currency` |
| `GET` | `/api/users` | `MANAGE_USERS` | List staff accounts |
| `POST` | `/api/users` | `MANAGE_USERS` | Create `CO_OWNER` or `EMPLOYEE` user |
| `GET` | `/api/users/:id` | `MANAGE_USERS` | Get staff user |
| `PUT` | `/api/users/:id` | `MANAGE_USERS` | Update staff user details/role/password |
| `DELETE` | `/api/users/:id` | `MANAGE_USERS` | Delete staff user (`OWNER` protected) |
| `GET` | `/api/roles` | Authenticated | View RBAC role-permission matrix |
| `PUT` | `/api/roles` | `OWNER` only | Update `CO_OWNER` / `EMPLOYEE` permissions |

---

## Checkout, PDF Receipt & WhatsApp Flow

1. **Configure Destination WhatsApp Number (`PUT /api/settings`)**:
```json
{
  "whatsapp_number": "+212600000000",
  "whatsapp_webhook_url": "",
  "store_name": "Digital Store",
  "currency": "USD"
}
```

2. **Place Order (`POST /api/orders`)**:
```json
{
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+15551234567",
  "paymentMethod": "CARD",
  "items": [
    { "productId": "<PRODUCT_ID>", "quantity": 2 }
  ]
}
```
The response includes:
- `receipt.pdfUrl`: `/api/orders/<ORDER_ID>/receipt` (compact 80mm restaurant-style PDF receipt)
- `receipt.downloadUrl`: `/api/orders/<ORDER_ID>/receipt?download=1`
- `receipt.jsonUrl`: `/api/orders/<ORDER_ID>/receipt?format=json`
- `whatsapp.message`: Formatted order summary
- `whatsapp.link`: Direct `https://wa.me/<DEST_NUMBER>?text=...` URL
- `whatsapp.webhookSent`: Boolean indicating whether an automated webhook POST succeeded
