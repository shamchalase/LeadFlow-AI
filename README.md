# LeadFlow AI — Multi-Tenant AI-Powered CRM & Lead Management SaaS

LeadFlow AI is a full-stack, multi-tenant CRM SaaS built with **Next.js, TypeScript, Tailwind CSS, Redux Toolkit / RTK Query, Express, PostgreSQL, Prisma ORM, Socket.io, Nodemailer (Mailpit), and local Ollama AI**.

## Key Features
- **Public SaaS Website**: Home, Features, Pricing, About, Contact, Login, Register, Forgot Password.
- **Multi-Tenant Auth & RBAC**: Organization registration, JWT access + rotating HTTP-only refresh cookies, Super Admin, Organization Owner, Manager, and Employee roles with strict backend tenant isolation.
- **CRM & Sales Pipeline**: Server-side paginated/filtered Leads, duplicate detection, CSV import/export, bulk assignment, drag-and-drop Kanban pipeline (`@dnd-kit`), and activity history.
- **Tasks & Follow-ups**: List & calendar views, overdue detection, duplicate-safe reminder notifications (`node-cron` + optional BullMQ/Redis).
- **Local Ollama AI**: AI email generator, lead summary, follow-up suggestions, lead qualification, WhatsApp draft generator, and authorized CRM Sales Assistant (gracefully handles offline Ollama).
- **Communication**: Real-time Socket.io team chat (1-to-1 & groups, typing, online presence, read receipts), SMTP/Mailpit email integration with logs & retry, and WhatsApp Mock + Meta Cloud API adapter.
- **Analytics & Billing**: Live PostgreSQL metrics, Recharts visualizations, CSV & PDF report exports, subscription plans, usage limits, and server-verified Demo / Stripe / Razorpay payment workflows.

## Project Structure
```text
d:\chatprj\
  backend/      # Express + TypeScript + Prisma (PostgreSQL) + Socket.io + Jest tests
  frontend/     # Next.js 14 + Tailwind + RTK Query + Playwright E2E tests
  docs/         # Architecture, Database, API, Setup, and Deployment guides
  docker-compose.yml
```

## Quick Start (Windows)
See [docs/setup-guide.md](docs/setup-guide.md) for complete step-by-step Windows instructions:
1. Ensure PostgreSQL is running (or run `docker compose up -d`).
2. Backend: `cd backend && copy .env.example .env && npm install && npm run db:push && npm run seed && npm run dev`
3. Frontend: `cd frontend && copy .env.example .env.local && npm install && npm run dev`
4. Open `http://localhost:3000` (API docs at `http://localhost:5000/api-docs`).

## Documentation
- [System Architecture](docs/architecture.md)
- [Database Design](docs/database.md)
- [API Documentation](docs/api-documentation.md)
- [Windows Setup Guide](docs/setup-guide.md)
- [Deployment Guide](docs/deployment.md)
