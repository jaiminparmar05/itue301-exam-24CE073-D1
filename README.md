# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Stack:** React (Vite) + Express.js + MongoDB (Mongoose) + JWT + bcrypt + node-cache + Node.js EventEmitter

---

## Overview

SwiftParcel is a full-stack courier booking and parcel tracking platform with role-based access for **Customers** and **Delivery Agents**:
- Customers can register, log in, book parcels from operational hubs with live charge estimation, view their shipments with client-side status filtering, and cancel `booked` parcels.
- Delivery Agents have access to a lazy-loaded Agent Panel (`/agent`), can toggle hub operational status (with cache invalidation), and advance parcel statuses forward-only (`booked` → `in-transit` → `out-for-delivery` → `delivered`).
- Frequently read hub data (`GET /api/v1/hubs`) is cached in memory with `node-cache` (60s TTL), and booking notifications run asynchronously via a custom `EventEmitter`.

---

## Project Structure

```text
awf/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   ├── auth.css
│   │   │   ├── components.css
│   │   │   ├── dashboard.css
│   │   │   └── global.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   └── package.json
├── backend/
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── seed/
│   │   └── seedHubs.js
│   ├── utils/
│   │   └── generateTrackingId.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── README.md
```

---

## Prerequisites & MongoDB Setup

1. **Node.js** (v18+ recommended) and **npm**
2. **MongoDB** running locally (`mongodb://127.0.0.1:27017/swiftparcel`) or MongoDB Atlas URI
3. Verify the local MongoDB service is running before starting the backend.

---

## Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_ORIGIN=http://localhost:5173
```

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000
```

---

## Installation & Run Instructions

### 1. Backend
```bash
cd backend
npm install
npm run seed      # Seeds 3 hubs (Ahmedabad, Surat, Vadodara) idempotently
npm start         # Runs: node server.js (or use npm run dev for nodemon)
```

### 2. Frontend
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev       # Starts Vite dev server at http://localhost:5173
```

### 3. Creating an Agent Account (For Testing)
Public registration (`POST /api/v1/auth/register`) always sets `role: "customer"`. To create an agent account for testing `/agent`, `PATCH /api/v1/hubs/:id`, and `PATCH /api/v1/parcels/:id/status`, register a user first and then update their `role` to `"agent"` in MongoDB Compass or `mongosh`:
```javascript
db.customers.updateOne(
  { email: "agent@swiftparcel.com" },
  { $set: { role: "agent" } }
)
```

### 4. Creating an Admin Account (Development Seed)
Public registration (`POST /api/v1/auth/register`) always sets `role: "customer"`. To create an admin account, provide credentials via environment variables (never hardcoded) and run the development seed script:
```bash
cd backend
ADMIN_EMAIL=admin@swiftparcel.com ADMIN_PASSWORD=ChooseAStrongPassword1 npm run seed:admin
```
*(In PowerShell: `$env:ADMIN_EMAIL="..."; $env:ADMIN_PASSWORD="..."; npm run seed:admin`)*

---

## Admin Module

### Overview & Frontend Routes
The Admin Console is lazy-loaded and protected by `AdminProtectedRoute` (which checks JWT presence and `role === "admin"`, redirecting customers to `/my-parcels`, agents to `/agent`, and unauthenticated users to `/login`):
- `/admin` — `AdminDashboard` (real MongoDB aggregation stats, status distribution, hub overview, recent parcels & activities)
- `/admin/customers` — `AdminCustomers` (search, pagination, parcel history modal, activate/deactivate `isActive`)
- `/admin/agents` — `AdminAgents` (search, pagination, create agent via API, activate/deactivate `isActive`)
- `/admin/parcels` — `AdminParcels` (search by tracking ID, filter by status/service type, read-only detail modal)
- `/admin/hubs` — `AdminHubs` (create, edit, toggle operational status with cache invalidation, delete with HTTP 409 guard if referenced by parcels)
- `/admin/activity` — `AdminActivity` (paginated, newest-first audit log of admin actions)

### Admin API Endpoints (`/api/v1/admin`)
All `/api/v1/admin/*` endpoints require `authGuard` + `authorize("admin")`:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/admin/dashboard` | Aggregated user, parcel, hub counts and non-cancelled revenue |
| `GET` | `/api/v1/admin/customers` | Paginated, searchable, sortable customer list with parcel counts |
| `GET` | `/api/v1/admin/customers/:id` | Customer details (no password) and parcel history |
| `PATCH` | `/api/v1/admin/customers/:id/status` | Activate/deactivate customer (`isActive`) + log activity |
| `GET` | `/api/v1/admin/agents` | Paginated, searchable delivery agent list (no passwords) |
| `POST` | `/api/v1/admin/agents` | Create delivery agent (bcrypt hashed, `role` forced to `agent`) + log activity |
| `GET` | `/api/v1/admin/agents/:id` | Delivery agent details (no password) |
| `PATCH` | `/api/v1/admin/agents/:id/status` | Activate/deactivate delivery agent (`isActive`) + log activity |
| `GET` | `/api/v1/admin/parcels` | Paginated, searchable, filterable parcel list with populated customer & hub |
| `GET` | `/api/v1/admin/parcels/:id` | Complete parcel details |
| `GET` | `/api/v1/admin/hubs` | Searchable, paginated hub list |
| `POST` | `/api/v1/admin/hubs` | Create hub, invalidate `hubs:all` cache, log activity |
| `PATCH` | `/api/v1/admin/hubs/:id` | Update hub, invalidate `hubs:all` cache, log activity |
| `DELETE` | `/api/v1/admin/hubs/:id` | Delete unreferenced hub (409 if parcels reference it), invalidate cache, log activity |
| `GET` | `/api/v1/admin/activity` | Paginated admin audit trail sorted newest first |

### Security & Testing Results
- **Authentication & RBAC:** `POST /api/v1/auth/login` issues a 1h JWT (`{ id, role }`) and blocks deactivated accounts (`isActive === false`) with HTTP `403`. Backend `authGuard` + `authorize("admin")` reject unauthenticated (`401`), customer (`403`), and agent (`403`) requests regardless of frontend `localStorage` tampering.
- **Verification:** Tested against isolated `swiftparcel_test` MongoDB and headless Chrome: Admin login, RBAC enforcement, dashboard revenue excluding cancelled parcels, customer/agent status toggling, agent creation & duplicate rejection (`409`), hub cache invalidation (`MISS` after update), referenced hub deletion guard (`409`), activity logging, and Customer/Agent regressions all passed (`npm run lint` 0 errors, `npm run build` succeeded).

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`role` forced to `customer`, bcrypt hashed) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/hubs` | Public | List hubs (cached 60s via `node-cache`, sets `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer | Validate body, verify operational hub, compute charge, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels sorted newest-first with populated hub |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel own `booked` parcel (`403` if not owner, `400` if not `booked`) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Forward-only transition: `booked` → `in-transit` → `out-for-delivery` → `delivered` |

### Charge Calculation Rule
- Base charge = `₹50 + ₹20 × weightKg`
- If `serviceType === "express"`, multiply by `1.5`
- Round to the nearest rupee (`Math.round`)

---

## Examination Analysis & Measurement Tables

### 1. Richardson Maturity Model (Task 3)
The SwiftParcel API reaches **Level 2 (HTTP Verbs & Status Codes)** of the Richardson Maturity Model. It organizes endpoints around distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/auth`) and uses semantically appropriate HTTP methods (`GET`, `POST`, `PATCH`) along with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

### 2. Frontend Bundle-Size Comparison (Task 2)
Run `npm run build` inside `frontend/` before and after lazy-loading `AgentPanel` to record both values:

| Build Configuration | Main JS Bundle Size | `AgentPanel` Chunk Size |
|---|---|---|
| Before `React.lazy()` (eager import) | _Not measured (no pre-lazy baseline in repo)_ | N/A |
| After `React.lazy()` + `Suspense` | `373.42 kB` (gzip `117.96 kB`) | `2.49 kB` (gzip `1.05 kB`) |

### 3. Hub Cache Response-Time Table (Task 5)
Measured 3 `MISS` and 3 `HIT` requests to `GET /api/v1/hubs` against the running backend (`node-cache`, 60s TTL, key `hubs:all`):

| Request | Cache Status (`X-Cache`) | Response Time (ms) |
|---|---|---|
| 1 | `MISS` | `9.23` |
| 2 | `MISS` | `6.54` |
| 3 | `MISS` | `5.94` |
| **Average MISS** | — | **`7.24`** |
| 4 | `HIT` | `3.12` |
| 5 | `HIT` | `6.14` |
| 6 | `HIT` | `2.49` |
| **Average HIT** | — | **`3.92`** |

*Interpretation:* Cache `HIT` responses are faster than `MISS` responses because they serve the hub list directly from in-memory `node-cache` without querying MongoDB over the network/disk.

### 4. Scaling Analysis (Task 5)
When SwiftParcel runs as 3 backend instances behind a load balancer, `node-cache` creates **per-instance cache inconsistency**: invalidating `hubs:all` on instance 1 leaves stale hub data cached on instances 2 and 3 until their 60-second TTL expires. Similarly, an in-process `EventEmitter` only delivers `parcel-booked` events inside the single Node.js process that handled the request, so notifications are lost if that instance crashes or restarts before the 2-second job completes. To maintain **stateless service design**, replace `node-cache` with a shared external cache such as **Redis**, and replace the in-process `EventEmitter` with a durable message broker/queue such as **RabbitMQ, BullMQ (Redis-backed), or AWS SQS** so all instances share state and background jobs survive instance restarts.
