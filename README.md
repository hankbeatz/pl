# P&L Target Management System — Popeyes Korea

Production-grade multi-store P&L management with workflow approvals, auto-calculation engine, and role-based dashboards.

---

## Quick Start (Docker)

```bash
# 1. Copy env file
cp .env.example .env
# Edit .env with your values

# 2. Start all services
docker compose up -d

# 3. Seed database (wait ~10s for Postgres to be ready)
docker exec pl_backend npm run seed

# 4. Open browser
# Frontend: http://localhost:3000
# API Docs:  http://localhost:4000/api/docs
```

---

## Local Development

### Prerequisites
- Node.js 20+
- PostgreSQL 16+

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set DB_* values to your local Postgres
npm run start:dev
# API: http://localhost:4000
# Docs: http://localhost:4000/api/docs

# Seed data
npm run seed
```

### Frontend
```bash
cd frontend
npm install
cp ../.env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev
# App: http://localhost:3000
```

---

## Test Accounts

| Email                | Password   | Role              |
|----------------------|------------|-------------------|
| admin@popeyes.kr     | admin123   | System Admin      |
| head@popeyes.kr      | head123    | Head of Ops       |
| oc1@popeyes.kr       | oc123      | OC (강남/홍대)    |
| oc2@popeyes.kr       | oc123      | OC (신촌/부산)    |
| store1@popeyes.kr    | store123   | Store Mgr (강남점)|
| store2@popeyes.kr    | store123   | Store Mgr (홍대점)|
| store3@popeyes.kr    | store123   | Store Mgr (신촌점)|
| store4@popeyes.kr    | store123   | Store Mgr (부산점)|

---

## Architecture

```
frontend/          Next.js 14 App Router + Recharts + TanStack Query
backend/           NestJS + TypeORM
  └── src/
      ├── auth/              JWT auth, guards, decorators
      ├── users/             User management
      ├── stores/            Store + OC assignment
      ├── pnl/               P&L records + controller
      │   └── calculation-engine/
      │       └── calculator.ts   ← Pure function, server-side only
      ├── approvals/         Workflow state machine
      ├── notifications/     In-app + email
      ├── dashboard/         Aggregated chart data
      ├── export/            Excel (ExcelJS)
      └── system-config/     Admin-managed config values
database/          PostgreSQL (auto-sync in dev, migrate in prod)
```

---

## P&L Calculation Engine

All calculations run **server-side only** via the pure function:

```typescript
import { calculatePnL } from './pnl/calculation-engine/calculator';
const result = calculatePnL(inputs);
```

Key formulas:
- `SALES = (TC_DI × AC_DI + TC_DV × AC_DV) × WD`
- `원재료 = SALES × (원가% + 편차% + 폐기% + 폐유%)`
- `고정배달비 = TC_DV × WD × 배달비_per_order`
- `EBITDA = SALES − B.직접비`
- Division-by-zero guarded, rates stored as decimals (0.25 = 25%)

---

## Workflow States

```
Draft → Submitted → OC Approved → Final Approved
              ↓                         ↓
        Revision Requested ←────────────┘
             ↑
       (loop back to Store Manager)
```

---

## Configurable Values (Admin → 시스템 설정)

| Key               | Default     | Description         |
|-------------------|-------------|---------------------|
| hourly_wage       | 9,860 KRW   | 시급                |
| box_unit_price    | 850 KRW     | 물류 객단가         |
| card_fee_rate     | 2.5%        | 카드 수수료율       |
| delivery_fee_rate | 5.8%        | 배달 수수료율       |
| royalty_rate      | 5.0%        | 로열티율            |
| advertising_rate  | 2.0%        | 기본 광고율         |

---

## Role-Based Access

| Feature               | Store Mgr | OC    | Head  | Admin |
|-----------------------|-----------|-------|-------|-------|
| Input P&L             | ✅ own    | ✗     | ✗     | ✅    |
| Submit                | ✅        | ✗     | ✗     | ✅    |
| OC Approve/Reject     | ✗         | ✅    | ✗     | ✅    |
| Head Approve/Reject   | ✗         | ✗     | ✅    | ✅    |
| View own store        | ✅        | ✅    | ✅    | ✅    |
| View all stores       | ✗         | assigned| ✅  | ✅    |
| Export Excel          | ✗         | ✅    | ✅    | ✅    |
| User/Store management | ✗         | ✗     | ✗     | ✅    |
| System config         | ✗         | ✗     | ✗     | ✅    |

---

## Database Indexes

- `pnl_records(store_id, year, month)` — primary lookups
- `pnl_records(status)` — workflow filters
- `notifications(user_id, is_read)` — notification queries
- `user_store_mappings(user_id, store_id)` — unique

---

## API Documentation

Swagger UI available at `http://localhost:4000/api/docs` (requires backend running).

Key endpoints:
- `POST /api/auth/login` — JWT login
- `GET  /api/pnl` — List P&L records (filtered by role)
- `POST /api/pnl/draft` — Save/update inputs + auto-recalculate
- `POST /api/pnl/:id/submit` — Submit for OC review
- `POST /api/pnl/:id/oc-approve` — OC approval
- `POST /api/pnl/:id/head-approve` — Final approval
- `GET  /api/dashboard/kpis` — KPI aggregates
- `GET  /api/dashboard/monthly-trend` — Chart data
- `GET  /api/export/excel` — Excel download

---

## Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | Next.js 14, React, TanStack Query   |
| Charts      | Recharts                            |
| Forms       | React Hook Form                     |
| Styling     | Tailwind CSS                        |
| State       | Zustand                             |
| Backend     | NestJS, TypeORM                     |
| Database    | PostgreSQL 16                       |
| Auth        | JWT (Passport)                      |
| Email       | Nodemailer                          |
| Export      | ExcelJS                             |
| Docker      | docker compose                      |
