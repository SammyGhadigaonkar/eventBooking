# Authentication & Authorization Flow

## Token Strategy
- **Access Token (JWT):** Short-lived (`15m`), signed with `JWT_ACCESS_SECRET`, sent in `Authorization: Bearer <token>`. Kept in memory/React auth context on the client (never stored as a long-lived secret in `localStorage`).
- **Refresh Token (Opaque random bytes):** Long-lived (`7d`), stored **hashed (SHA-256)** in MongoDB `RefreshToken`, delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookie scoped to `/api/v1/auth`.
- **Rotation:** Every `POST /auth/refresh` revokes the used refresh token and issues a new pair.
- **Logout:** Revokes the refresh token in DB and clears the cookie.

## Password Security
- Hashed with `bcryptjs` (salt rounds: `12`).
- `passwordHash` has `select: false` in Mongoose schema so it is never accidentally returned in JSON.
- **Forgot/Reset Password:** Generates 32-byte random token, stores SHA-256 hash in `PasswordResetToken` with 30-minute TTL, single-use (`usedAt`). Response is always generic to prevent email enumeration.

## Role-Based Authorization (RBAC)
- `requireAuth` validates JWT, verifies user exists, is not soft-deleted, and has `status === 'ACTIVE'`.
- `requireRole('ADMIN')` enforces admin-only routes on the backend (frontend route guards are UX only).
- Resource ownership checks ensure users can only view/cancel/pay for their own bookings, payments, and tickets.
