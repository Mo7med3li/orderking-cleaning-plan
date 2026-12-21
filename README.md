# OrderKing Cleaning Plan Manager

Cleaning plan system for the OrderKing full-stack challenge: **mobile** (Expo) · **backend** (Fastify) · **dashboard** (Vite + TanStack Router).

```
mobile  ──JWT──►  backend  ──►  Supabase (Auth + Postgres + Storage)
dashboard ─JWT─►     ▲
```

## Packages

| Folder | Stack | Role |
|--------|--------|------|
| [`mobile/`](./mobile) | Expo + React Native | Staff rooms, QR scan, offline sync, history |
| [`backend/`](./backend) | Fastify + Zod + Supabase | Business rules + REST API |
| [`dashboard/`](./dashboard) | Vite + React + Tailwind + TanStack Router | Admin rooms, schedules, proof trail, exports |

## Quick start

```bash
# API
cd backend && cp .env.example .env && npm install && npm run dev

# Admin (new terminal)
cd dashboard && cp .env.example .env && npm install && npm run dev

# Mobile (new terminal)
cd mobile && cp .env.example .env && npm install && npm start
```

Database setup, seed credentials, and video links are added in later steps.

## Videos

- Walkthrough (4–5 min) — link added before submission
- Strength showcase (Mobile Application, 2–3 min) — link added before submission
