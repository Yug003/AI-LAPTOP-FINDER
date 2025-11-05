# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Commands

- Install deps: npm install
- Dev server: npm run dev
- Build: npm run build
- Start (prod): npm run start
- Lint (Next.js ESLint): npm run lint
- Prisma Client: npm run db:generate
- Push Prisma schema: npm run db:push
- Prisma Studio (DB UI): npm run db:studio

Notes:
- Env vars required: DATABASE_URL (PostgreSQL), OPENAI_API_KEY (optional; enables AI). Use .env locally. See README.md for example values.
- Tests are not configured in this repo. If a test runner is added later, document how to run a single test here.

## Architecture overview

- Framework: Next.js 14 App Router with TypeScript and Tailwind.
- App Router (app/):
  - Pages: app/page.tsx (home), app/compare/page.tsx, app/dashboard/page.tsx, app/chat/page.tsx, app/laptop/[id]/page.tsx, app/layout.tsx.
  - API Routes:
    - GET /api/laptops (app/api/laptops/route.ts):
      - Supports query: minPrice, maxPrice, purpose (filtering), id (single item), ids=1,2,3 (batch by IDs).
      - Data source: prefers PostgreSQL via Prisma (model Laptop), falls back to data/laptops.json when DB unavailable.
    - GET /api/laptops/[id] (app/api/laptops/[id]/route.ts): single laptop by numeric index; Prisma first, JSON fallback.
    - POST /api/recommend (app/api/recommend/route.ts):
      - Filters candidate laptops from JSON, then (if OPENAI_API_KEY set) calls OpenAI chat.completions to rank and explain.
      - Returns items: [{ laptop, rank, explanation }]. Provides deterministic fallback summaries when no key or on API error.
    - POST /api/compare (app/api/compare/route.ts):
      - Compares 2–3 laptops by indices with an AI-written summary (OpenAI when key present; otherwise fallback text).
    - POST /api/chat (app/api/chat/route.ts): conversational assistant; tries gpt-4o-mini then gpt-4-turbo; exports runtime = "edge".
- Data and ORM:
  - data/laptops.json: primary seed dataset used by APIs when DB is absent.
  - prisma/schema.prisma: PostgreSQL datasource (DATABASE_URL). Models: User, Laptop (specs is Json; images String[]). Prisma Client is created in lib/prisma.ts with global caching and query logging in dev.
- UI and styling:
  - components/: shared React components.
  - Tailwind configured in tailwind.config.ts; scans pages/, components/, app/.
- Tooling/config:
  - TypeScript strict config with path alias '@/': see tsconfig.json (paths { "@/*": ["./*"] }).
  - ESLint via next/core-web-vitals (.eslintrc.json).
  - next.config.js enables reactStrictMode.
  - vercel.json pins buildCommand, outputDirectory, and framework for Vercel deployments.

## Development tips specific to this repo

- Database optional: Most APIs work without a running DB using the JSON fallback; when DATABASE_URL is set and prisma db:push has been run, APIs will prefer the DB.
- Images for sample laptops are referenced under /public/images/sample-laptops/... by convention from app/api logic; ensure assets exist if you change dataset naming.
- OpenAI usage: Safe fallbacks are baked in; missing or failing OPENAI_API_KEY won’t crash endpoints but will degrade AI features.

## Quickstart (local)

1) npm install
2) Create .env with DATABASE_URL and (optionally) OPENAI_API_KEY
3) Initialize Prisma (optional but recommended):
   - npm run db:generate
   - npm run db:push
4) Start dev server: npm run dev

## Deployment

- Vercel recommended. vercel.json is provided; ensure env vars are set in the project: DATABASE_URL, OPENAI_API_KEY.
