# Deployment Guide

Each application deploys independently from this monorepo:

| App | Recommended Platform | Root Directory | Build Command | Output / Start |
| :--- | :--- | :--- | :--- | :--- |
| `apps/website` | Vercel / Netlify | `apps/website` (or repo root) | `npm run build:website` | `apps/website/dist` |
| `apps/admin` | Vercel / Netlify | `apps/admin` (or repo root) | `npm run build:admin` | `apps/admin/dist` |
| `apps/api` | Render / Railway / Fly.io | repo root | `npm ci` | `node apps/api/src/server.js` |
| Database | MongoDB Atlas (M0+ Replica Set) | Managed Cloud | — | `MONGODB_URI` |

## Production Checklist
1. Use a **MongoDB Atlas replica set** URI so multi-document transactions are active.
2. Generate strong unique secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PAYMENT_WEBHOOK_SECRET`).
3. Set `NODE_ENV=production` so refresh cookies enable `Secure`.
4. Set exact `CORS_ORIGINS` matching deployed Website and Admin URLs.
5. Switch `STORAGE_PROVIDER` to Cloudinary/S3 so uploaded images persist across container restarts.
6. Configure real `SMTP_*` credentials (`EMAIL_PROVIDER=smtp`).
7. Plug in Razorpay or Stripe adapter and configure live webhook endpoint + secret.
8. Add SPA fallback rewrite (`/* -> /index.html`) on Website and Admin static hosts.
