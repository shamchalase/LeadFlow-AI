# LeadFlow AI — Windows & Local Development Setup Guide (PostgreSQL)

## Prerequisites (Windows)
1. **Node.js 20 LTS** (`node -v`, `npm -v`)
2. **PostgreSQL 15+** (local PostgreSQL installer or free hosted PostgreSQL like Neon/Supabase)
3. **Git** (`git --version`)
4. **Ollama for Windows** (optional, for local AI inference; app gracefully falls back if offline)

## 1. Create the PostgreSQL Database
Open **pgAdmin** or **psql** and create the database (and optional test database):
```sql
CREATE DATABASE leadflow_ai;
CREATE DATABASE leadflow_ai_test;
```
*(Or use Docker: `docker compose up -d` which starts PostgreSQL 16 with database `leadflow_ai` and user/password `postgres`/`postgres`.)*

## 2. Configure & Start Backend
```bat
cd /d d:\chatprj\backend
copy .env.example .env
```
Edit `d:\chatprj\backend\.env` and set your PostgreSQL credentials in `DATABASE_URL`:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/leadflow_ai?schema=public
```
Then install dependencies, push the Prisma schema to PostgreSQL, seed demo data, and start the server:
```bat
npm install
npm run db:push
npm run seed
npm run dev
```
- Backend API: `http://localhost:5000`
- Swagger API Docs: `http://localhost:5000/api-docs`
- Prisma Studio (optional DB viewer): `npm run db:studio`

## 3. Configure & Start Frontend
Open a second Command Prompt window:
```bat
cd /d d:\chatprj\frontend
copy .env.example .env.local
npm install
npm run dev
```
- Frontend App: `http://localhost:3000`

## 4. Seeded Demo Accounts (Password: `Demo@12345`)
- **Organization Owner**: `owner@acme-demo.local`
- **Manager**: `manager@acme-demo.local`
- **Employee**: `employee@acme-demo.local`
- **Super Admin**: `superadmin@leadflow.local`

## 5. Running Tests
Backend Jest tests (ensure `TEST_DATABASE_URL` in `backend\.env` points to `leadflow_ai_test` with `npx prisma db push` run against it):
```bat
cd /d d:\chatprj\backend
npm test
```

Frontend Playwright E2E tests (with backend + frontend running):
```bat
cd /d d:\chatprj\frontend
npx playwright install chromium
npm run test:e2e
```
