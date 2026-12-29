# Architectural Decisions Log (ADR)

## ADR-001: MERN Monorepo with npm Workspaces (Option C)
- **Decision:** Use npm workspaces with `apps/website`, `apps/admin`, `apps/api`, and `packages/shared`. Modern ES Modules JavaScript + shared Zod schemas.
- **Reason:** Matches user selection (Option C), uses already-installed `npm 11.16.0` (no extra package manager), keeps beginner readability high while enforcing runtime type safety via Zod.

## ADR-002: Integer Minor-Unit Currency Storage
- **Decision:** Store all prices, fees, taxes, totals, and refunds as integer minor units (e.g., INR paise).
- **Reason:** Eliminates floating-point precision bugs in pricing breakdowns and payment reconciliation.

## ADR-003: Atomic Conditional `$inc` + Replica-Set Transactions
- **Decision:** Always guard ticket reservation with atomic conditional MongoDB updates checking `totalQuantity - (reservedQuantity + soldQuantity) >= quantity`, wrapped in a MongoDB session/transaction when connected to a replica set.
- **Reason:** Prevents overselling reliably even during high-concurrency ticket drops, while gracefully supporting standalone local MongoDB during dev.

## ADR-004: Mock Payment Provider with Real HMAC-SHA256 Signing
- **Decision:** Build payment behind a provider adapter interface defaulting to `mock`, implementing real HMAC-SHA256 signatures and signed webhook payloads.
- **Reason:** Allows full end-to-end checkout, failure, timeout, idempotency, and webhook testing without requiring live gateway credentials yet, and makes adding Razorpay/Stripe straightforward.

## ADR-005: Rotating `HttpOnly` Refresh Cookies + Short-Lived Access JWTs
- **Decision:** Store only hashed refresh tokens in DB + `HttpOnly` cookie; keep short-lived access JWTs in memory.
- **Reason:** Strongly resists XSS token theft while supporting immediate revocation on logout or account suspension.
