# Security Guidelines

- **Auth & RBAC:** Short-lived JWTs + rotating `HttpOnly` refresh cookies; strict backend role & ownership checks on every protected route.
- **Validation:** Every API request body/query/params parsed via Zod schemas before reaching controllers; explicit allowlists for sort fields.
- **NoSQL Injection Prevention:** Zod strips unexpected object operators (`$ne`, `$gt`) and Mongoose queries use explicit typed fields.
- **Headers & CORS:** `helmet` enabled (with `crossOriginResourcePolicy: cross-origin` only for serving uploaded images); strict CORS origin allowlist from `CORS_ORIGINS`.
- **Rate Limiting:** Global API limiter + stricter limits on `/auth/login`, `/auth/register`, `/auth/forgot-password`, and `POST /bookings`.
- **Payments:** HMAC-SHA256 verification with `crypto.timingSafeEqual`; idempotent webhook processing; zero card data stored.
- **File Uploads:** Allowlist MIME types (`image/jpeg`, `image/png`, `image/webp`), enforce size cap (`MAX_UPLOAD_MB`), sanitize extensions, assign UUID filenames.
- **Secrets:** Validated at startup; `.env` excluded by `.gitignore`; sensitive tokens hashed before storage; passwords hashed with `bcryptjs` (cost 12).
- **Auditability:** All admin mutations write an `AdminAuditLog` entry.
