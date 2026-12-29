# Changelog

All notable changes to EventPulse are documented in this file.

## [1.0.0-alpha.1] - 2026-12-29
### Added
- Monorepo setup with npm workspaces (`apps/api`, `apps/website`, `apps/admin`, `packages/shared`).
- Complete documentation suite (`AGENTS.md`, `PROJECT_CONTEXT.md`, `DEVELOPMENT_GUIDELINES.md`, and 15 files under `docs/`).
- `@eventpulse/shared` enums, money/pricing helpers, and Zod validation schemas.
- `@eventpulse/api` Express + Mongoose REST API (`/api/v1`) with:
  - JWT access + rotating `HttpOnly` refresh cookie auth and forgot/reset password flow.
  - RBAC (`USER`, `ADMIN`) and immutable `AdminAuditLog`.
  - CRUD for Categories, Locations, Artists, Events, Sessions, TicketTypes, Users.
  - Atomic overselling-proof ticket reservation, `Idempotency-Key`, and automated hold expiration sweep.
  - Mock Payment Adapter with HMAC-SHA256 verification, signed webhooks, refunds, and reconciliation reports.
  - QR-code ticket generation upon confirmed payment.
  - Non-blocking email notification service with HTML templates.
  - Rate limiting, Helmet, strict CORS, upload validation, structured logging, and sample seed script.
- `@eventpulse/website` responsive public event discovery, booking, checkout, QR ticket, and profile app.
- `@eventpulse/admin` responsive dark admin dashboard with KPI cards, Recharts analytics, all 8 management modules, and audit logs.
- Automated unit and API tests plus GitHub Actions CI workflow.
