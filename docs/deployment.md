# LeadFlow AI — Production Deployment Guide

## Recommended Production Topology
- **Frontend**: Vercel (Next.js App Router)
- **Backend + Socket.io**: Render, Railway, or a Docker host supporting persistent WebSockets
- **Database**: Managed PostgreSQL (Neon, Supabase, AWS RDS, or Render Postgres)
- **Redis** (optional for multi-instance BullMQ job locking): Upstash Redis or managed Redis (`ENABLE_REDIS=true`)
- **Local / Private AI**: Self-hosted Ollama GPU/CPU node behind a private VPC URL (`OLLAMA_BASE_URL`)

## Environment Checklist
1. Generate strong 64-char secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
2. Set `DATABASE_URL` to your production PostgreSQL connection string (`?sslmode=require` if required by your host) and run `npx prisma migrate deploy`.
3. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none` (if frontend and backend are on different domains over HTTPS), and set `FRONTEND_URL` to your exact HTTPS origin.
4. Configure real SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) or configure per-organization SMTP in `/dashboard/integrations`.
5. To enable live billing instead of `demo` mode, set `BILLING_MODE=live` and configure:
   - Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` -> point Stripe webhook to `https://api.yourdomain.com/api/v1/payments/webhooks/stripe`
   - Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` -> point Razorpay webhook to `https://api.yourdomain.com/api/v1/payments/webhooks/razorpay`
6. Never expose backend `.env` values in `frontend/.env.local` (only `NEXT_PUBLIC_*` variables are safe for browser bundles).

## Build Commands
- Backend: `cd backend && npm ci && npm run build && npm start`
- Frontend: `cd frontend && npm ci && npm run build && npm start`
