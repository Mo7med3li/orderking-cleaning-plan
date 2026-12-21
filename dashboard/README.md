# OrderKing Cleaning Plan Manager — Admin Dashboard

Vite + React + TypeScript + Tailwind. Layout uses a central `axios/api-client`, domain `apis/` modules, `pages/`, and `components/layout`.

Routing uses **TanStack Router** (file routes under `src/routes/`). Data loading uses **TanStack Query**.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Address of the Fastify API, for example `http://localhost:3000` |
| `VITE_SUPABASE_URL` | Supabase project URL for the live scan feed |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable or anon key for the live scan feed |

If the Supabase values are missing, the live feed still lists the latest saved scans and says that live updates are not configured.

## Pages

| Route | Page |
|-------|------|
| `/login` | Admin login. A staff account sees “Admin access only.” |
| `/dashboard` | Overview KPI cards, room status for today, and the live scan feed |
| `/rooms` | Rooms, schedules, staff assignment, and QR display and printing |
| `/proof-trail` | Recorded scans with filters, scan details, and audit verification |
| `/overdue` | Overdue cleanings by date range, and PDF or CSV proof export |

The header has a light and dark theme switch. The choice is saved in the browser.

## Demo login

| Email | Password |
|-------|----------|
| `admin@orderking.local` | `Password123!` |

## Checks

```bash
npm run build
npm run lint
```
