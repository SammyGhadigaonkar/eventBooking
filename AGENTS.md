# AGENTS.md — Antigravity Project Instructions

> **Source of truth rule:** Never rely solely on chat history. Documentation inside this repository is the canonical memory of the project.

## Before Starting Any Task
1. Read `PROJECT_CONTEXT.md` completely.
2. Read the relevant docs in `docs/` (`SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `BOOKING_WORKFLOW.md`, `PAYMENT_WORKFLOW.md`, `AUTHENTICATION_FLOW.md`, `SECURITY_GUIDELINES.md`).
3. Inspect the actual source files you plan to touch.
4. Check completed vs pending modules and identify downstream impacts (shared schemas, website, admin, tests).

## After Completing Any Task
1. Update `PROJECT_CONTEXT.md` (status, next task, known issues, architectural notes).
2. Append an entry to `docs/DEVELOPMENT_LOG.md`.
3. Update `CHANGELOG.md` for user-visible changes.
4. Update `docs/API_DOCUMENTATION.md` / `docs/DATABASE_DESIGN.md` / `docs/DECISIONS.md` whenever contracts change.
5. Update `docs/DEVELOPMENT_ROADMAP.md` statuses after verification passes.

## Non-Negotiable Engineering Rules
- **Backend is authoritative** for authentication, RBAC, pricing, fees, taxes, ticket inventory, booking status, and payment status.
- **Never trust frontend** availability counts, totals, roles, or payment success flags.
- **Prevent overselling** using atomic conditional inventory updates (`$inc` with availability filter) inside MongoDB transactions whenever replica set is enabled.
- **Money in integer minor units** (`priceMinor`, `totalMinor`, e.g., paise) with ISO `currency` code (`INR`).
- **Idempotency** on booking creation (`Idempotency-Key`) and payment webhooks (`providerEventId` unique index).
- **Validate inputs with Zod** from `@eventpulse/shared` on both client and server.
- **Do not commit secrets** (`.env`, private keys, credentials). Keep `.env.example` updated.
- **Verify before claiming done:** run relevant tests and frontend builds before marking tasks complete.
