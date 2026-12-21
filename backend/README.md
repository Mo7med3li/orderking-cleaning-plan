# OrderKing Cleaning Plan Manager — Backend

Fastify + TypeScript REST API. Folder layout uses feature modules (`modules/`, `middlewares/`, `services/`, Zod `schema/`) with Fastify and Supabase.

## Setup

```bash
cp .env.example .env
# fill SUPABASE_* values
npm install
npm run dev
```

The API listens on `http://localhost:3000`.

Schema, auth, rooms, scans, reports, and seed data are added in later steps.
