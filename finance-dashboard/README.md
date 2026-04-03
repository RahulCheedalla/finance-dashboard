# Finance Dashboard API — by Rahul Cheedalla

A role-based finance records management backend built entirely on **Node.js 22 built-in modules** — zero npm dependencies.

## Live Demo

> Deploy to any Node.js 22+ host (Railway, Render, Fly.io).
> After deployment, set `PORT` and `JWT_SECRET` env vars and the server is ready.

## Quick Start

```bash
git clone <your-repo>
cd finance-dashboard
node --version   # Must be v22+
node index.js
```

Server starts at `http://localhost:3000`

---

## Tech Stack

| Layer        | Choice                          | Why                                              |
|-------------|----------------------------------|--------------------------------------------------|
| Runtime     | Node.js 22                       | Built-in SQLite & `crypto.randomUUID()` — no deps |
| HTTP        | `node:http` (raw)                | No Express needed; custom router keeps it lean   |
| Database    | `node:sqlite` (built-in SQLite)  | Zero setup, file-based, fully relational         |
| Auth        | Custom HS256 JWT (`node:crypto`) | PBKDF2 password hashing, no bcrypt needed        |
| Validation  | Custom validator                 | Lightweight, purpose-built for this schema       |

---

## Project Structure

```
finance-dashboard/
├── index.js                  # Entry point
├── src/
│   ├── app.js                # HTTP server setup, body parsing, CORS
│   ├── db.js                 # SQLite init, schema, indexes
│   ├── router.js             # Route registry + param matching + middleware chains
│   ├── seed.js               # Demo users + sample transactions
│   ├── docs.js               # Self-documenting API spec (served at /api/docs)
│   ├── controllers/
│   │   ├── auth.controller.js          # Login, /me, change-password
│   │   ├── users.controller.js         # Admin CRUD for users
│   │   ├── transactions.controller.js  # Financial records CRUD + filtering
│   │   └── dashboard.controller.js     # Analytics aggregations
│   ├── middleware/
│   │   └── auth.js           # JWT verification + role guards
│   └── utils/
│       ├── crypto.js         # hashPassword, verifyPassword, signToken, verifyToken
│       ├── id.js             # crypto.randomUUID() wrapper
│       ├── response.js       # HTTP response helpers (ok, created, badRequest, etc.)
│       └── validate.js       # Field-level validation engine
└── finance.db                # Auto-created SQLite file on first run
```

---

## Roles & Permissions

| Action                          | Viewer | Analyst | Admin |
|--------------------------------|--------|---------|-------|
| View transactions               | ✅     | ✅      | ✅    |
| View dashboard summary          | ✅     | ✅      | ✅    |
| View recent activity            | ✅     | ✅      | ✅    |
| Create transactions             | ❌     | ✅      | ✅    |
| Edit/delete own transactions    | ❌     | ✅      | ✅    |
| Edit/delete any transaction     | ❌     | ❌      | ✅    |
| Category breakdown & trends     | ❌     | ✅      | ✅    |
| Manage users (CRUD)             | ❌     | ❌      | ✅    |

---

## Demo Credentials

| Email                  | Password     | Role    |
|------------------------|--------------|---------|
| admin@example.com      | Admin@123    | admin   |
| analyst@example.com    | Analyst@123  | analyst |
| viewer@example.com     | Viewer@123   | viewer  |

---

## API Reference

Full interactive docs at: `GET /api/docs`

### Authentication

All endpoints (except login and health) require:
```
Authorization: Bearer <token>
```

### Endpoints

#### Auth
| Method | Path                          | Auth | Roles        |
|--------|-------------------------------|------|--------------|
| POST   | /api/auth/login               | No   | —            |
| GET    | /api/auth/me                  | Yes  | All          |
| PATCH  | /api/auth/change-password     | Yes  | All          |

#### Users
| Method | Path                | Auth | Roles |
|--------|---------------------|------|-------|
| GET    | /api/users          | Yes  | admin |
| POST   | /api/users          | Yes  | admin |
| GET    | /api/users/:id      | Yes  | admin |
| PATCH  | /api/users/:id      | Yes  | admin |
| DELETE | /api/users/:id      | Yes  | admin |

#### Transactions
| Method | Path                              | Auth | Roles              |
|--------|-----------------------------------|------|--------------------|
| GET    | /api/transactions                 | Yes  | All                |
| POST   | /api/transactions                 | Yes  | admin, analyst     |
| GET    | /api/transactions/categories      | Yes  | All                |
| GET    | /api/transactions/:id             | Yes  | All                |
| PATCH  | /api/transactions/:id             | Yes  | admin, analyst     |
| DELETE | /api/transactions/:id             | Yes  | admin, analyst     |

#### Dashboard
| Method | Path                               | Auth | Roles          |
|--------|------------------------------------|------|----------------|
| GET    | /api/dashboard/summary             | Yes  | All            |
| GET    | /api/dashboard/categories          | Yes  | admin, analyst |
| GET    | /api/dashboard/trends/monthly      | Yes  | admin, analyst |
| GET    | /api/dashboard/trends/weekly       | Yes  | admin, analyst |
| GET    | /api/dashboard/recent              | Yes  | All            |
| GET    | /api/dashboard/top-categories      | Yes  | admin, analyst |

---

## Example Requests

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin@123"}'
```

### Create Transaction
```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "amount": 1500,
    "type": "income",
    "category": "Freelance",
    "date": "2025-04-01",
    "notes": "Website redesign project"
  }'
```

### Filter Transactions
```bash
curl "http://localhost:3000/api/transactions?type=expense&date_from=2025-01-01&date_to=2025-03-31&sort=amount&order=desc" \
  -H "Authorization: Bearer <token>"
```

### Dashboard Summary (date range)
```bash
curl "http://localhost:3000/api/dashboard/summary?date_from=2025-01-01&date_to=2025-03-31" \
  -H "Authorization: Bearer <token>"
```

### Monthly Trends
```bash
curl "http://localhost:3000/api/dashboard/trends/monthly?year=2025" \
  -H "Authorization: Bearer <token>"
```

### Create User (admin only)
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Dana Analyst",
    "email": "dana@example.com",
    "password": "Secure@123",
    "role": "analyst"
  }'
```

---

## Error Response Format

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "amount", "message": "amount must be at least 0.01" },
    { "field": "type",   "message": "type must be one of: income, expense" }
  ]
}
```

---

## Transaction Categories

**Income:** Salary, Freelance, Investment, Gift, Other Income

**Expense:** Food, Rent, Transport, Entertainment, Healthcare, Utilities, Education, Shopping, Travel, Other Expense

---

## Environment Variables

| Variable     | Default                         | Description              |
|-------------|----------------------------------|--------------------------|
| PORT        | 3000                             | Server port              |
| JWT_SECRET  | finance-dashboard-super-secret   | JWT signing key          |
| DB_PATH     | ./finance.db                     | SQLite file location     |

---

## Technical Decisions & Tradeoffs

### Zero dependencies
**Decision:** Use only Node.js 22 built-ins (`node:http`, `node:sqlite`, `node:crypto`).

**Why:** Demonstrates understanding of HTTP fundamentals and reduces supply chain risk. Node 22's built-in SQLite is production-grade.

**Tradeoff:** Custom router and validator add ~100 lines that Express would provide for free. Acceptable for a bounded assessment project.

### SQLite over PostgreSQL
**Decision:** SQLite with WAL mode and foreign keys enabled.

**Why:** Zero setup, file-based, fully relational with indexes. For a dashboard with moderate write load, SQLite handles thousands of concurrent reads easily.

**Tradeoff:** Not suitable for multi-instance horizontal scaling. Switching to PostgreSQL would require replacing only `db.js`.

### Custom HS256 JWT
**Decision:** Hand-rolled JWT using `crypto.createHmac` + PBKDF2 password hashing.

**Why:** Node's `crypto` module is fully capable. PBKDF2 with 10,000 iterations and 64-byte output is secure. Avoids `jsonwebtoken` and `bcryptjs` npm packages.

**Tradeoff:** The implementation doesn't support token refresh or revocation. In production, a Redis-backed token blacklist would be needed.

### Role-based middleware guards
**Decision:** `authenticate` middleware verifies JWT and attaches `req.user`; separate `authorize(...roles)` guard checks permissions.

**Why:** Clean separation — auth and authz are distinct concerns. Easy to compose: `chain(authenticate, adminOnly, controller)`.

**Tradeoff:** No attribute-based access control (ABAC). The analyst's "own records only" rule is enforced inside the controller, not as a reusable policy object.

### Pagination on all list endpoints
**Decision:** All list endpoints return `{ data, pagination: { total, page, limit, pages } }`.

**Why:** Prevents unbounded queries. `limit` is capped at 100.

---

## Deployment (Render / Railway)

1. Push repo to GitHub
2. Create a new Web Service, connect repo
3. Set build command: *(none)*
4. Set start command: `node index.js`
5. Set env vars: `JWT_SECRET`, `PORT`
6. Deploy — the SQLite file is ephemeral on serverless hosts; for persistence use a volume mount or switch `DB_PATH` to a mounted disk path.
