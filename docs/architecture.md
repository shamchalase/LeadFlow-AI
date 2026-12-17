# LeadFlow AI — System Architecture

## Overview
LeadFlow AI is a multi-tenant B2B CRM & Lead Management SaaS split into two TypeScript applications inside a single monorepo:
- **`frontend/`**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Redux Toolkit + RTK Query, React Hook Form + Zod, Recharts, dnd-kit, Socket.io Client.
- **`backend/`**: Node.js, Express, TypeScript, PostgreSQL + Prisma ORM, JWT + HTTP-only refresh token rotation, Socket.io, Nodemailer, BullMQ/Redis (with `node-cron` fallback), PDFKit, Swagger/OpenAPI.

## Multi-Tenancy & Security Model
1. **Server-Derived Tenant Context**: Every organization-owned table stores `organizationId` with a foreign key to `Organization`. Authenticated middleware (`src/middleware/auth.middleware.ts`) verifies the JWT access token, loads the user and organization from PostgreSQL, and attaches `req.auth.organizationId`. Any `organizationId` supplied in a client request body or query is ignored.
2. **Role-Based Access Control (RBAC)**:
   - `super_admin`: Platform overview, organization suspension/activation, plan configuration, global audit logs.
   - `organization_owner`: Full organization settings, team management, billing, integrations, all leads/analytics.
   - `manager`: Team leads, lead assignment, follow-ups, team reports, audit logs.
   - `employee`: Assigned leads, lead activities, follow-up tasks, AI drafts for assigned leads, internal chat.
3. **Authentication**:
   - Short-lived JWT Access Token (`15m` default) sent via `Authorization: Bearer <token>`.
   - Long-lived Refresh Token (`7d` default) stored in an HTTP-only cookie scoped to `/api/v1/auth` with SHA-256 hash rotation and reuse detection.
4. **Local-First AI & Free Dev Stack**:
   - **AI**: `OllamaProvider` (`src/modules/ai/ai.provider.ts`) sends prompts only to local Ollama (`http://localhost:11434`). If Ollama is unreachable, structured fallback responses are returned with clear AI-review labels.
   - **Email**: Nodemailer uses Mailpit (`localhost:1025`, UI at `http://localhost:8025`) by default in development.
   - **WhatsApp**: Uses `Mock` adapter in development while enforcing lead `whatsappOptIn` consent, with Meta Cloud API adapter + HMAC webhook verification ready for production credentials.
   - **Billing**: Uses server-signed HMAC Demo Checkout (`BILLING_MODE=demo`) and supports signed Stripe & Razorpay webhooks (`POST /api/v1/payments/webhooks/*`).
