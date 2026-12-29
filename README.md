# EventPulse — Event Booking Platform

A full-stack, production-structured **MERN monorepo** event-booking platform with:
- **Public Website (`apps/website`)** — Discover events, search & filter, explore venues/artists/sessions, reserve tickets atomically, pay via a signed mock gateway, and download/view QR tickets.
- **Admin Dashboard (`apps/admin`)** — Dark analytics dashboard inspired by *Black Dashboard React* with KPI cards, Recharts revenue visualizations, CRUD for users, categories, locations, artists, events, sessions/ticket tiers, bookings, payments, refunds, reconciliation, and audit logs.
- **Backend API (`apps/api`)** — Secure Express + MongoDB (Mongoose) REST API (`/api/v1`) with JWT + rotating `HttpOnly` refresh cookies, RBAC, Zod validation, atomic overselling prevention, booking hold expiry sweep, `Idempotency-Key`, HMAC-signed mock payment webhooks, QR code generation, rate limiting, and non-blocking email templates.
- **Shared Package (`packages/shared`)** — Single source of truth for enums, money/pricing calculations, and Zod validation schemas.

> Note: Inspired by layout patterns of `insider.in/mumbai` and Creative Tim *Black Dashboard React* — 100% original branding and code.

## Repository Structure

```text
event-booking-application/
├── apps/
│   ├── website/       # React + Vite public app (http://localhost:5173)
│   ├── admin/         # React + Vite admin app (http://localhost:5174)
│   └── api/           # Express + Mongoose API (http://localhost:5000)
├── packages/
│   └── shared/        # Shared Zod schemas, enums & pricing math
├── docs/              # 15 architecture, API, DB, workflow & security docs
├── .github/workflows/ # CI pipeline
├── AGENTS.md          # Project rules for Antigravity
└── PROJECT_CONTEXT.md # Canonical project memory
```

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` into `apps/api/.env`, `apps/website/.env`, and `apps/admin/.env` (or edit them with your MongoDB Atlas URI).

Optional local MongoDB replica set via Docker:
```bash
docker compose up -d
```

### 3. Seed Sample Data (Events, Locations, Artists, Sessions, Users)
```bash
npm run seed
```
Default seeded credentials (development only):
- **Admin:** `admin@eventpulse.local` / `Admin@12345`
- **User:** `demo@eventpulse.local` / `User@12345`

### 4. Run Applications (in separate terminals)
```bash
npm run dev:api      # http://localhost:5000/api/v1/health
npm run dev:website  # http://localhost:5173
npm run dev:admin    # http://localhost:5174
```

### 5. Run Tests & Production Builds
```bash
npm run test:all
npm run build
```

## Documentation
See the [`docs/`](./docs) directory for full specifications:
- [Project Overview](./docs/PROJECT_OVERVIEW.md)
- [Requirements](./docs/REQUIREMENTS.md)
- [System Architecture](./docs/SYSTEM_ARCHITECTURE.md)
- [Database Design](./docs/DATABASE_DESIGN.md)
- [API Documentation](./docs/API_DOCUMENTATION.md)
- [Booking Workflow](./docs/BOOKING_WORKFLOW.md)
- [Payment Workflow](./docs/PAYMENT_WORKFLOW.md)
- [Authentication Flow](./docs/AUTHENTICATION_FLOW.md)
- [Security Guidelines](./docs/SECURITY_GUIDELINES.md)
- [Testing Strategy](./docs/TESTING_STRATEGY.md)
- [Deployment Guide](./docs/DEPLOYMENT_GUIDE.md)
- [Development Roadmap](./docs/DEVELOPMENT_ROADMAP.md)
- [Architecture Decisions](./docs/DECISIONS.md)

## License
[MIT](./LICENSE)
