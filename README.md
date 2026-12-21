# OrderKing Cleaning Plan Manager

Cleaning plan system for the OrderKing full-stack challenge: **mobile** (Expo) · **backend** (Fastify) · **dashboard** (Vite + TanStack Router).

```
mobile  ──JWT──►  backend  ──►  Supabase (Auth + Postgres + Storage)
dashboard ─JWT─►     ▲
dashboard ─Realtime─► Supabase (new scans for the live feed)
```

Staff scan a room QR code on the phone, including while offline. The admin dashboard manages rooms and schedules, reviews the proof trail, checks overdue cleanings, and exports proof as PDF or CSV.

## Packages

| Folder | Stack | Role |
|--------|--------|------|
| [`mobile/`](./mobile) | Expo + React Native | Staff rooms, QR scan, offline sync, history |
| [`backend/`](./backend) | Fastify + Zod + Supabase | Business rules + REST API |
| [`dashboard/`](./dashboard) | Vite + React + Tailwind + TanStack Router | Admin overview, rooms, schedules, proof trail, overdue, exports, live scan feed |

## Requirements

- Node.js 20 or newer
- A Supabase project with Auth, Postgres, and Storage
- Expo Go, or an Android or iOS emulator, for the mobile app

## Setup

### 1. Database

In the Supabase SQL Editor, run [`backend/supabase/schema.sql`](./backend/supabase/schema.sql). It creates the tables, constraints, row level security policies, the private `scan-photos` bucket, and the Realtime publication for new scans.

### 2. API

```bash
cd backend
cp .env.example .env
# fill SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY
npm install
npm run seed
npm run dev
```

The API listens on `http://localhost:3000`.

### 3. Admin dashboard

```bash
cd dashboard
cp .env.example .env
# set VITE_API_URL to the API address
# set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for the live scan feed
npm install
npm run dev
```

Vite prints the local dashboard address, usually `http://localhost:5173`.

### 4. Mobile app

```bash
cd mobile
cp .env.example .env
# set EXPO_PUBLIC_API_URL for the device that runs the app
npm install
npm start
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

## Demo credentials

`npm run seed` in `backend` creates these accounts:

| Role | Email | Password | Use |
|------|-------|----------|-----|
| Admin | `admin@orderking.local` | `Password123!` | Dashboard |
| Staff | `staff@orderking.local` | `Password123!` | Mobile app, as Amira Hassan |

The seed adds 10 rooms on floors 1 and 2, a schedule for each room, and one week of scans. One cleaning is left without a scan so the overdue report has a missed cleaning.

## Features

- Mobile: login, registration, password reset, today’s rooms with search and filters, QR scanning with checklist and photo, offline queue with automatic sync, scan history, and profile.
- Backend: authentication and roles, rooms and schedules, QR tokens, idempotent scans and batch sync, private photo storage, proof trail, overdue report, PDF and CSV export, audit hash chain, and overview totals.
- Dashboard: admin login, overview KPI cards, room and schedule management, QR display and printing, proof trail with audit verification, overdue list, PDF and CSV export, light and dark theme, and a live feed of new scans.

## Checks

```bash
cd backend && npm run build
cd ../dashboard && npm run build && npm run lint
cd ../mobile && npm run typecheck
```

## Project links

- GitHub: https://github.com/Mo7med3li/orderking-cleaning-plan

## Videos

- Walkthrough (4–5 min): https://drive.google.com/file/d/1Hb0pV4iUCZF8-rt9RO0_Eoq0uULuUeUP/view?usp=sharing
- Strength showcase (dashboard, 2–3 min): https://drive.google.com/file/d/1AkYWJ_cBinAoruQ_hqqq54p5Zk-BBBc-/view?usp=sharing

The walkthrough shows an offline scan queued in airplane mode, automatic sync after reconnecting, the proof trail in the dashboard, a proof export for that room, the code structure, and one technical decision.

The Strength Showcase covers Mobile Application, because offline scanning and sync is the strongest part of this project.

Upload both videos to Google Drive with “Anyone with the link can view”, then replace the two lines above with those links.
