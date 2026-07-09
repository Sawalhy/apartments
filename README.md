# Nawy Apartments

A full-stack apartment listing application: browse, search, and filter apartments, view details with photo galleries, and publish new listings with photos uploaded directly to object storage.

Built for the Nawy software engineer hiring assignment.

**Stack:** NestJS · Prisma · PostgreSQL · MinIO (S3-compatible object storage) · Next.js (App Router) · Tailwind CSS · Docker Compose

## Quick start

The only prerequisite is Docker.

```bash
docker compose up --build
```

First boot takes a couple of minutes: it builds both images, runs database migrations, and seeds sample data (4 projects, 14 apartments, with photos downloaded into MinIO). When the log settles:

| URL | What |
|---|---|
| http://localhost:3000 | **The app** |
| http://localhost:4000/api/docs | **Swagger UI** (interactive API docs) |
| http://localhost:4000/api/v1 | REST API base |
| http://localhost:9001 | MinIO console (`nawy-storage` / `nawy_storage_secret`) |

No `.env` file is needed — compose ships working defaults. Everything overridable is documented in [.env.example](.env.example).

> Seeding downloads sample photos from the internet. If the machine is offline, the app still seeds and works fully — listings simply start without photos.

## What's implemented

- **Backend (NestJS + TypeScript)**
  - `GET /api/v1/apartments` — paginated listing with search (unit name / unit number / project name), filters (project, min bedrooms, price range, status), and sorting
  - `GET /api/v1/apartments/:id` — full details
  - `POST /api/v1/apartments` — create a listing (attach to an existing project, or create a project on the fly)
  - `POST /api/v1/apartments/:id/images/presign` + `…/images/confirm` — direct-to-S3 photo uploads via presigned POST policies (size & content-type limits enforced by the storage layer itself)
  - `GET /api/v1/projects`, `GET /api/v1/health`
  - Request validation on every input, a single error envelope for every failure, OpenAPI docs generated from the code
- **Frontend (Next.js App Router)**
  - Listing page — server-rendered from URL search params, streaming with Suspense, skeleton loading states, numbered pagination
  - Details page — server-rendered, photo gallery, SEO metadata
  - Add-apartment page — validated form with drag-and-drop photo upload and per-file progress
  - Responsive throughout (mobile-first), custom design system on Tailwind tokens
- **Database:** PostgreSQL with a normalized schema (`Project → Apartment → ApartmentImage`), versioned migrations applied automatically on start
- **Storage:** photos in MinIO, an S3-compatible object store, using the industry-standard presigned-upload pattern (the S3 API is the de-facto standard for object storage)

## API documentation

- **Swagger UI:** http://localhost:4000/api/docs (interactive, try requests in the browser)
- **OpenAPI spec:** committed at [openapi.json](openapi.json) — regenerate with `npm run openapi:export` in `backend/`
- Error responses always use one envelope shape (`statusCode`, `error`, `message`, `details?`, `path`, `timestamp`)

## Project structure

```
├── docker-compose.yml         # postgres + minio + backend + frontend, single command
├── openapi.json               # committed OpenAPI 3 spec (generated from code)
├── backend/
│   ├── prisma/                # schema + versioned migrations
│   └── src/
│       ├── apartments/        # listing/details/create + photo upload endpoints
│       ├── projects/          # project list endpoint
│       ├── storage/           # S3/MinIO wrapper (presigned POSTs, verification)
│       ├── seed/              # idempotent sample-data seeding
│       ├── health/            # DB-backed health probe (drives compose ordering)
│       ├── prisma/            # PrismaService
│       └── common/            # config validation, error envelope, pagination, filters
└── frontend/
    └── src/
        ├── app/               # routes (listing, details, create) + loading/error states
        ├── components/ui/     # hand-built design system (button, input, card, …)
        ├── components/apartments/  # cards, grid, search bar, gallery, form
        └── lib/               # typed API clients, URL-state helpers, formatting
```

## Running without Docker (development)

```bash
# 1. Start just the infrastructure
docker compose up postgres minio

# 2. Backend (http://localhost:4000)
cd backend
cp .env.example .env
npm ci
npx prisma migrate deploy
npm run start:dev

# 3. Frontend (http://localhost:3000)
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

## Design notes

Key decisions (framework choice, data model, pagination style, upload architecture, SSR/CSR split, error-handling strategy) are documented in `docs/`:

- `docs/architecture-decisions.md` — every significant decision, with alternatives and tradeoffs
- `docs/object-storage.md` — the MinIO photo-upload pipeline, end to end
- `docs/error-handling.md` — the error model, backend to frontend
- `docs/rendering-strategy.md` — what renders on the server vs the client, and why
- `docs/search-and-filter.md` — how search works, from URL to SQL

## Assignment notes

- **Search & filter bonus:** implemented (unit name, unit number, project — plus price/bedroom/status filters and sorting).
- **Scope cuts, made deliberately:** no authentication (a public demo API; write endpoints would get auth in production), no server-side image resizing (Next.js image optimization covers responsive delivery), automated tests deferred (the architecture keeps controllers thin and services pure to stay test-ready).
