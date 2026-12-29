# Development Log

## 2026-12-29
- Audited empty workspace `c:\Users\SAMRUDDHI\Desktop\finalProject` and empty GitHub repository `https://github.com/SammyGhadigaonkar/eventBooking`.
- Confirmed `Event Booking Application.pdf` is not present; user approved proceeding from prompt requirements.
- Locked architecture decisions with user: **Option C (MERN Monorepo)**, **Mock HMAC payment adapter**, recommended v1 features enabled, zero paid external dependencies required locally.
- Created monorepo root configuration (`package.json`, `.gitignore`, `.env.example`, `docker-compose.yml`, `.github/workflows/ci.yml`, `LICENSE`).
- Authored `AGENTS.md`, `PROJECT_CONTEXT.md`, `DEVELOPMENT_GUIDELINES.md`, `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, and all 15 documents in `docs/`.
- Built `@eventpulse/shared` (enums, integer minor-unit pricing math, Zod validation schemas, tests).
- Built `@eventpulse/api` (Express + Mongoose REST API, JWT/refresh-cookie auth, RBAC, atomic inventory reservation, booking expiry sweep, mock HMAC-SHA256 payment provider + signed webhooks, refunds, QR ticket generation, non-blocking email templates, audit logs, upload middleware, sample seed script, Supertest tests).
- Built `@eventpulse/website` (React + Vite + Tailwind public event discovery, listing filters, event details, venue/artist pages, auth pages, profile & QR tickets, booking countdown & mock payment simulator, static/policy/error/404 pages).
- Built `@eventpulse/admin` (React + Vite + Tailwind + Recharts dark dashboard with KPI cards, charts, and CRUD for users, events, sessions/ticket tiers, categories, locations, artists, bookings, payments/refunds/CSV export, and audit logs).
- Verified: `npm install` (0 errors), `npm run test:all` (4/4 shared tests + 7/7 API tests passed), `npm run build` (`apps/website` and `apps/admin` Vite production builds succeeded).
- Fixed MongoDB text index bug in `apps/api/src/models/Event.js`: added `{ language_override: 'searchLanguage' }` so human-readable event `language` values like `"English / Hindi"` do not fail MongoDB text indexing during seed or event creation.
- Seeded live local MongoDB (`mongodb://localhost:27017/eventpulse`): verified 2 users (Admin + Demo User), 6 events, 1 confirmed booking/payment (`DASH_REV_MINOR=169228`), and admin login API returning `ROLE=ADMIN`.
