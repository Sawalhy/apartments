# Architecture decisions

Every significant decision in this project, with the alternatives considered and why the tradeoff landed where it did. Ordered roughly by how much they shape the system.

---

## 1. NestJS for the backend

**Alternatives:** Express, Fastify, Koa (all + TypeScript).

**Why Nest:** modules and dependency injection give the project a conventional, instantly-readable layout; `class-validator` DTOs give declarative request validation; and `@nestjs/swagger` generates the OpenAPI spec **from the code**, so the API documentation cannot drift from reality.

**Tradeoff:** for a seven-endpoint API, Nest is heavier than Express — more abstraction, decorators, DI indirection. Accepted: the structure and free OpenAPI generation pay for themselves even at this size, and the app has obvious growth seams (auth guard, caching interceptor, more modules).

## 2. PostgreSQL + Prisma, normalized schema

**Alternatives:** MongoDB; TypeORM or raw SQL for access.

**Why Postgres:** apartment listings are relational at their core — units belong to projects, photos belong to units, and search spans a join (`project.name`). Foreign keys and unique constraints (`@@unique([projectId, unitNumber])`) push data integrity into the database instead of application code.

**Why Prisma:** fully typed queries against the schema (a `where` clause with a typo does not compile), first-class migrations, and readable data access. TypeORM is more "Nest-native" but looser on types; raw SQL is more control than this project needs.

**Version pin:** Prisma is pinned to the v6 line. Prisma 7 landed recently with a breaking configuration model (driver adapters, `prisma.config.ts`); for a project that must run first-try from a fresh clone, the battle-tested major wins over the newest one.

**Schema shape:** `Project → Apartment → ApartmentImage`, rather than a flat table with a `project` string column. Real-estate data genuinely has this shape; it makes the project filter a foreign-key lookup instead of a string match, and photos get ordering (`sortOrder`) and a `isCover` flag.

**Money:** `price` is `Decimal(12,2)`, never a float — floats cannot represent decimal amounts exactly. Serialized to a number at the API boundary (safe for these magnitudes; a string field would be the next step if fractional currencies at extreme scale mattered).

## 3. Offset pagination (`page` + `pageSize`)

**Alternative:** cursor (keyset) pagination.

**Why offset:** the UI is a browsable catalogue: numbered pages, "page 2 of 4", jumping to a page — all of which need offset + a total count and are awkward or impossible with cursors. Page state lives in the URL (`?page=3`), which makes results shareable and back/forward-friendly, and plugs directly into server rendering. `pageSize` is capped at 50 to protect the database.

**When the answer flips:** an infinite-scroll feed over high-churn data at large scale — cursor pagination avoids deep `OFFSET` scans and the row-shifting duplicates/skips offset suffers when data changes between requests. At this catalogue's scale, those costs are immaterial; results are also sorted with an `id` tie-breaker so ordering is deterministic.

## 4. Photo uploads: presigned POST policies, direct to storage

**Alternatives considered:**
1. Multipart upload through the API (API receives bytes, writes to S3)
2. Presigned **PUT** URLs
3. Presigned **POST** policies ← chosen

**Why direct-to-storage at all:** the API never proxies file bytes — no large-body handling, no upload traffic through the Node process. This is the industry-standard pattern for user uploads, and because it targets the S3 API it works unchanged against any S3-compatible object store (MinIO here).

**Why POST policies over PUT:** a presigned PUT cannot reliably enforce a size limit — the signature covers the URL, not the body length. A POST *policy* can: `content-length-range` and an exact `Content-Type` condition are part of the signed policy document, so **the storage layer itself rejects** an oversized or mistyped upload even if a client bypasses the UI entirely. (The content-type condition binds the *declared* MIME type; the files' bytes are not sniffed — a limitation noted under scope cuts.)

**Confirm step:** uploads become database records only after the backend HEAD-verifies each object (exists, size, content type). The storage object is the source of truth, not the client's claim.

## 5. Error handling: domain exceptions + one global filter

Services throw domain errors (`EntityNotFoundError`, `DuplicateEntityError`…) that know nothing about HTTP. One global exception filter maps them — plus validation failures, Prisma errors, and anything unexpected — into a single response envelope (`statusCode/error/message/details?/path/timestamp`), logging internals server-side without leaking them to clients.

**Why:** out of the box, different failure sources produce differently-shaped responses, and raw Prisma errors can leak internals as 500s. One choke point gives clients a single contract and keeps business logic transport-free (and unit-testable without HTTP).

## 6. SSR-first frontend, client components only where interactive

Listing and details pages are Server Components (SEO, fast first paint, no client data fetching); only the genuinely interactive pieces — search bar, image gallery, create form — are Client Components. Search and filter state lives in the URL, so the server re-renders results while the search bar stays responsive (`router.replace` inside a `useTransition`, with old results visible until new ones stream in behind `Suspense`). URL state also makes every filtered view shareable and back/forward-friendly.

## 7. No TanStack Query (or other client data library)

With SSR pages and URL-driven search there is almost no client-side data fetching left — one mutation flow (create + upload). Plain `fetch` in the submit handler covers it. A cache/invalidation library earns its place in client-heavy UIs (optimistic updates, background refetch, infinite scroll); here it would be dependency weight without a job. The few client deps that *are* included (react-hook-form + zod for a multi-section validated form) directly replace meaningful hand-rolled code.

## 8. No component library — hand-built design system

**Alternative:** shadcn/ui (or MUI/Chakra).

The UI is ~12 small components (button, input, select, card, badge, skeleton, pagination…), hand-built on Tailwind v4 design tokens (`@theme`): warm paper background, ink text, one emerald accent, hairline borders, a serif display face (Fraunces) against Inter body text. At this component count a library adds more surface area than it saves, and the result avoids the recognizable off-the-shelf look.

## 9. Same-origin proxying instead of CORS

The browser never calls the backend or storage cross-origin:

- `/api/*` → Next.js rewrite → backend (internal Docker DNS)
- `/storage/*` → Next.js rewrite → MinIO (photo serving)

**Why:** zero CORS configuration anywhere, internal service names stay internal, and one origin in the browser. It also quietly solves a real containerization trap: the next/image optimizer fetches source images *from inside the frontend container*, where a browser-facing URL like `localhost:9000` points at the wrong host. The `/storage` proxy gives one URL that is valid from both the browser and the container. (The exception that proves the rule: presigned uploads go direct to storage by design — that path is signed and size-capped.)

## 10. Config validated at boot

All environment variables pass through one `class-validator`-validated class before the app starts; a missing `DATABASE_URL` fails in one readable line at boot rather than as a confusing runtime error mid-request. Defaults are development-friendly; docker-compose supplies production-shaped values.

## 11. Seeding as part of the application

`SEED_ON_START=true` (compose default) seeds sample projects/apartments — and uploads sample photos into MinIO — **only when the database is empty**, so restarts never duplicate and user data is never touched. It runs inside the app (after migrations, via an application bootstrap hook) so it reuses the same Prisma/storage services rather than a parallel script with its own wiring. Photo downloads are best-effort with a per-file timeout: offline machines still get a fully working, photo-less seed.

## 12. Monorepo without workspace tooling

`backend/` and `frontend/` in one repository (one clone, one compose file, atomic review) but with independent `package.json`s and no Turborepo/Nx — two apps with zero shared code do not justify workspace machinery.

## 13. Deliberate scope cuts

Documented rather than silent:

- **No authentication.** Write endpoints are open — fine for a self-contained demo, unacceptable in production, where they would get an auth guard (JWT/session) before anything else. The module structure leaves an obvious seam.
- **No content sniffing on uploads.** The upload pipeline enforces size and *declared* content type at the storage layer, but does not inspect file bytes (magic numbers). Production hardening would add server-side validation or an upload-scanning step.
- **No server-side image resizing.** Next.js image optimization already delivers responsive, lazily-loaded, format-negotiated variants at display time. Generating thumbnails at upload (a background worker + `sharp`) becomes worthwhile once original sizes or traffic grow.
- **Automated tests deferred.** A deliberate cut to prioritize a complete, working feature set; the architecture stays test-ready: controllers are thin pass-throughs, logic lives in services that depend on injectable seams (`PrismaService`, `StorageService`), domain errors are plain classes, and mappers are pure functions.
- **No orphaned-upload cleanup job.** An uploaded-but-never-confirmed object is possible (browser closed mid-flow). The fix is an object-storage lifecycle rule or a periodic sweep comparing storage keys to database rows — designed, not built.
