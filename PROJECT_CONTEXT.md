# PROJECT_CONTEXT.md — Canonical Project Memory

## Project Overview
- **Name:** EventPulse (Event Booking Application)
- **Repository:** `https://github.com/SammyGhadigaonkar/eventBooking`
- **Brand:** Original design inspired by `insider.in/mumbai` (public website) and Creative Tim *Black Dashboard React* (admin dashboard). No third-party branding or assets copied.
- **Architecture:** MERN Monorepo using npm workspaces (`apps/website`, `apps/admin`, `apps/api`, `packages/shared`).

## Approved Technology Stack (Option C — MERN)
- **Public Website (`apps/website`):** React 18 + Vite + Tailwind CSS v3 + React Router v6 + TanStack Query v5 + React Hook Form + Zod + Lucide Icons
- **Admin Dashboard (`apps/admin`):** React 18 + Vite + Tailwind CSS v3 + React Router v6 + TanStack Query v5 + React Hook Form + Zod + Recharts + Lucide Icons
- **Backend API (`apps/api`):** Node.js (ESM) + Express + MongoDB + Mongoose 8 + Zod + Helmet + CORS + Express Rate Limit + Pino logger + QRCode + Nodemailer
- **Shared Package (`packages/shared`):** Pure ESM JavaScript with shared enums, constants, money/pricing helpers, and Zod validation schemas
- **Payment Provider:** Mock/Test Payment Adapter (`PAYMENT_PROVIDER=mock`) implementing real HMAC-SHA256 signatures, order creation, server-side verification, and signed webhook events so Razorpay/Stripe can plug in cleanly later.
- **Storage:** Local validated `/uploads` storage behind a clean abstraction (`storageService`) for dev; swap in Cloudinary/S3 in production.
- **Email:** Abstracted async email service with branded HTML templates; defaults to `console` logger in dev when SMTP credentials are not configured.

## Key Architectural Decisions
- Separate deployable apps (`website`, `admin`, `api`) communicating over REST `/api/v1`.
- Money stored as integer minor units (e.g., `₹499.00` = `49900` paise).
- Auth uses short-lived JWT access token + rotating `HttpOnly` refresh cookie backed by hashed DB `RefreshToken` records.
- Overselling prevented via atomic conditional MongoDB updates on `TicketType` (`available >= quantity`) + optional multi-document transaction wrapper when connected to a replica set (e.g., MongoDB Atlas or `docker-compose.yml`).
- Unpaid booking holds expire automatically after `BOOKING_HOLD_MINUTES` (default 10 min) via an idempotent background sweep job.
- `AdminAuditLog` records every admin mutation (create/update/delete/status/refund).

## Repository Layout
- `apps/api/` — Express + Mongoose REST API, services, models, seed, tests
- `apps/website/` — Public event discovery, booking, mock payment checkout, QR tickets, profile
- `apps/admin/` — Dark admin dashboard with KPIs, Recharts analytics, 8 CRUD modules, audit logs
- `packages/shared/` — Shared constants, pricing math, Zod schemas
- `docs/` — 15 architecture, design, workflow, security, testing, and roadmap documents
- `.github/workflows/ci.yml` — Automated tests + production builds

## Module Status
- **Completed:** Root monorepo config, 15 docs under `docs/`, `AGENTS.md`, `PROJECT_CONTEXT.md`, `@eventpulse/shared` (enums, pricing math, Zod schemas, 4/4 tests passing), `@eventpulse/api` (Express + Mongoose REST API, JWT/cookie auth, RBAC, atomic inventory, expiry sweep, mock HMAC payment provider, QR tickets, email templates, seed script, 7/7 tests passing), `@eventpulse/website` (all pages A–I, Vite build passing), `@eventpulse/admin` (dark dashboard, Recharts analytics, all 8 modules + categories + audit logs, Vite build passing)
- **Ongoing:** GitHub repository initialization and push (`https://github.com/SammyGhadigaonkar/eventBooking`)
- **Pending:** Live MongoDB Atlas URI verification & seed run, real Razorpay/Stripe gateway plugin, Cloudinary/S3 upload adapter, Coupons & Interactive Calendar (optional v1.1), Playwright E2E suite, Production cloud deployment

## Known Issues / Notes
- `Event Booking Application.pdf` was not present in the workspace; requirements are sourced from the user's prompt.
- `multer@1.x` and `recharts@2.x` emit npm deprecation warnings during install; plan clean upgrades (`multer@2`, `recharts@3`) in a maintenance PR.
- To run live with MongoDB, set `MONGODB_URI` in `apps/api/.env` (MongoDB Atlas free tier M0 is recommended for full transaction support), then run `npm run seed`.

## Current Development Phase
- **Phase 17:** GitHub setup, final commit, and push to `origin/main`.

## Next Task
- Push committed repository to `https://github.com/SammyGhadigaonkar/eventBooking`, connect MongoDB Atlas URI, run `npm run seed`, and execute live E2E concurrency/booking verification.
