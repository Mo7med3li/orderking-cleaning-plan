# OrderKing Cleaning Plan Manager — Backend

Fastify + TypeScript REST API. Folder layout uses feature modules (`modules/`, `middlewares/`, `services/`, Zod `schema/`) with Fastify and Supabase.

## Setup

```bash
cp .env.example .env
# fill SUPABASE_* values
npm install
npm run seed
npm run dev
```

The API listens on `http://localhost:3000`.

Apply `supabase/schema.sql` in the Supabase SQL Editor before running the seed.

## Seed data

`npm run seed` adds the demo accounts, 10 rooms on floors 1 and 2, one schedule per room, and one week of scans. One cleaning on yesterday is left without a scan, so the overdue report includes it. Running the seed again skips rows that already exist.

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@orderking.local` | `Password123!` |
| Staff | `staff@orderking.local` | `Password123!` |
