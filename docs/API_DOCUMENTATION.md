# REST API Documentation (`/api/v1`)

## Standard Response Format
- **Success:** `{ "success": true, "data": ..., "meta": { "page": 1, "limit": 12, "total": 42, "totalPages": 4 } }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [] }, "requestId": "..." }`

## Endpoints

### Health
- `GET /health` — Service & DB readiness check.

### Auth (`/auth`)
- `POST /auth/register` — Register `USER`, return access token & set `HttpOnly` refresh cookie.
- `POST /auth/login` — Authenticate user or admin, set refresh cookie.
- `POST /auth/refresh` — Rotate refresh cookie & issue fresh access token.
- `POST /auth/logout` — Revoke refresh token & clear cookie.
- `POST /auth/forgot-password` — Generate single-use hashed reset token (generic response).
- `POST /auth/reset-password` — Reset password using token.

### Users (`/users` & `/admin/users`)
- `GET /users/me` — Current authenticated user profile.
- `PATCH /users/me` — Update name/phone.
- `PATCH /users/me/password` — Change password.
- `GET /admin/users` — Paginated search/filter/sort user list.
- `POST /admin/users` — Admin create user.
- `GET /admin/users/:id`, `PATCH /admin/users/:id`, `DELETE /admin/users/:id` — Admin CRUD / soft deactivate.

### Categories (`/categories` & `/admin/categories`)
- `GET /categories` — Public active categories.
- `GET /admin/categories`, `POST /admin/categories`, `PATCH /admin/categories/:id`, `DELETE /admin/categories/:id`.

### Locations (`/locations` & `/admin/locations`)
- `GET /locations`, `GET /locations/:slugOrId` (includes related upcoming published events).
- `GET /admin/locations`, `POST /admin/locations`, `PATCH /admin/locations/:id`, `DELETE /admin/locations/:id`.

### Artists (`/artists` & `/admin/artists`)
- `GET /artists`, `GET /artists/:slugOrId` (includes associated published events).
- `GET /admin/artists`, `POST /admin/artists`, `PATCH /admin/artists/:id`, `DELETE /admin/artists/:id`.

### Events (`/events` & `/admin/events`)
- `GET /events` — Query params: `page`, `limit`, `search`, `category`, `location`, `artist`, `mode`, `dateFrom`, `dateTo`, `featured`, `popular`, `sortBy`, `sortOrder`.
- `GET /events/:slugOrId` — Event details with populated category, location, artists, upcoming sessions & ticket types with live `availableQuantity`.
- `GET /admin/events`, `POST /admin/events`, `GET /admin/events/:id`, `PATCH /admin/events/:id`, `PATCH /admin/events/:id/status`, `DELETE /admin/events/:id`.

### Sessions & Ticket Types
- `GET /events/:eventId/sessions` — Event sessions + ticket types.
- `GET /sessions/:id` — Single session + ticket types.
- `GET /admin/sessions`, `POST /admin/events/:eventId/sessions`, `PATCH /admin/sessions/:id`, `DELETE /admin/sessions/:id`.
- `POST /admin/sessions/:sessionId/ticket-types`, `PATCH /admin/ticket-types/:id`, `DELETE /admin/ticket-types/:id`.

### Bookings (`/bookings` & `/admin/bookings`)
- `POST /bookings` — Header: `Idempotency-Key` (recommended). Reserves inventory atomically & returns `PENDING_PAYMENT` booking with server-computed price breakdown.
- `GET /bookings/me` — Current user booking history.
- `GET /bookings/:id` — Owner or Admin booking details + payment + QR tickets.
- `POST /bookings/:id/cancel` — Cancel booking, release reserved inventory (or mark refund required for confirmed bookings).
- `GET /admin/bookings`, `GET /admin/events/:eventId/bookings`, `PATCH /admin/bookings/:id/status`.

### Payments (`/payments` & `/admin/payments`)
- `POST /payments/initiate` — Create gateway order for `PENDING_PAYMENT` booking.
- `POST /payments/verify` — Verify HMAC signature server-side & confirm booking atomically.
- `POST /payments/mock/simulate` — Dev/mock helper (disabled when `PAYMENT_PROVIDER !== 'mock'`) that sends a signed webhook payload mimicking gateway success/failure/timeout.
- `POST /payments/webhooks/:provider` — Authoritative HMAC-signed raw-body webhook handler (idempotent via `providerEventId`).
- `GET /payments/:id` — Owner or Admin payment details.
- `GET /admin/payments`, `GET /admin/payments/reports`, `POST /admin/payments/:id/refund`.

### Admin Dashboard, Audit & Uploads
- `GET /admin/dashboard/summary` — KPIs, revenue time-series, payment status stats, recent bookings, event performance.
- `GET /admin/audit-logs` — Paginated audit log.
- `POST /admin/uploads/image` — Multipart validated image upload.
