# Testing Strategy

## Test Layers
1. **Shared Package Unit Tests (`packages/shared/tests`):**
   - Money formatting (`formatMoney`) and integer minor-unit pricing math (`computeBookingTotals`).
   - Zod schema validation for auth, events, sessions, bookings, and pagination.
2. **Backend API Unit & Security Tests (`apps/api/tests`):**
   - HMAC-SHA256 order & webhook signature generation and constant-time verification (valid + tampered).
   - `ApiError` / `ApiResponse` envelope formatting and pagination bounds.
   - Slug generation & QR payload generation.
   - Express app HTTP smoke tests via Supertest (health endpoint, 404 envelope, Zod validation rejection, unauthenticated RBAC rejection on `/admin/*`, mock payment simulation validation).
3. **Concurrency Verification (with live MongoDB):**
   - Fire simultaneous `POST /bookings` requests against limited `TicketType` stock and verify exact allocation with zero overselling.
4. **Frontend Build Verification:**
   - Run production Vite builds for both `apps/website` and `apps/admin` confirming zero bundling or import errors.
5. **Recommended Next-Step E2E (Playwright):**
   - Discover event → Filter → Login → Reserve → Mock Pay (Success/Failure) → QR Ticket → Admin Refund.
