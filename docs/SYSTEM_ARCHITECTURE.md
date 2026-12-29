# System Architecture

EventPulse uses a **MERN Monorepo (npm workspaces)** with three independently deployable applications plus one shared validation/constants package.

```mermaid
flowchart LR
    U["Public User Browser"] --> W["apps/website (React + Vite :5173)"]
    A["Admin Browser"] --> AD["apps/admin (React + Vite :5174)"]
    W -->|"REST /api/v1"| API["apps/api (Express :5000)"]
    AD -->|"REST /api/v1 (RBAC)"| API
    API --> DB[("MongoDB (Mongoose)")]
    API --> FS["Storage Service (Local / Cloud)"]
    API --> EM["Email Service (Console / SMTP)"]
    API --> PG["Payment Provider (Mock HMAC / Razorpay / Stripe)"]
    PG -->|"Signed Webhook"| API
```

## Layer Responsibilities
- **`packages/shared`:** Enums, currency/pricing math (`computeBookingTotals`), formatters, and Zod schemas shared by client forms and server validation.
- **`apps/api`:** Authoritative business logic, JWT/cookie auth, RBAC, atomic ticket inventory, booking hold expiry sweep, payment verification, webhooks, QR generation, audit logging, uploads, emails.
- **`apps/website`:** Public discovery, search/filtering, venue/artist pages, booking & mock checkout flow, user profile, QR ticket viewing.
- **`apps/admin`:** Protected dark dashboard, KPI cards, Recharts visualizations, CRUD for all entities, booking cancellation/refunds, payment reconciliation, CSV export, audit logs.
