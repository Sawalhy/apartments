# Error handling

One rule drives the whole design: **every failure, from any layer, leaves the API in exactly one shape** — and internals never leak.

## The envelope

Every non-2xx response:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Request validation failed",
  "details": [
    { "field": "price", "messages": ["price must be a positive number"] },
    { "field": "files.2.contentType", "messages": ["contentType must be one of…"] }
  ],
  "path": "/api/v1/apartments",
  "timestamp": "2026-07-08T12:34:56.000Z"
}
```

`details` appears only for field-level validation failures (including nested paths into arrays). Clients — and the create form specifically — can rely on this contract without inspecting what *kind* of failure occurred.

## The layers

```
request
  │
  ├─ 1. ValidationPipe (DTOs)        shape errors → 400 + details[]
  │
  ├─ 2. Services                     business rules → domain exceptions
  │        EntityNotFoundError         (no HTTP knowledge)
  │        DuplicateEntityError
  │        InvalidInputError
  │        UploadVerificationError
  │
  └─ 3. GlobalExceptionFilter        the single choke point
           domain → status mapping     404 / 409 / 400
           Prisma safety net           P2002→409, P2025→404, P2003→400
           unexpected → 500            full stack logged, generic message returned
```

**1 — Validation at the edge.** Every body and query string passes through a global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted` (unknown fields are rejected, not silently dropped). A custom exception factory flattens class-validator's error tree into the `details[]` array, preserving nested paths (`files.2.contentType`).

**2 — Domain exceptions in services.** Services throw errors that describe *what went wrong in the domain* (`EntityNotFoundError('Apartment', id)`), not how to respond over HTTP. Two payoffs: services stay unit-testable without any HTTP machinery, and the same service could back a different transport (queue consumer, GraphQL) unchanged.

**3 — One global filter.** Maps domain exceptions to status codes, normalizes thrown `HttpException`s into the envelope, translates known Prisma error codes that slip through as a safety net (services translate the important ones themselves, with better messages — e.g. duplicate unit number → a human-readable 409), and converts anything unexpected into a bare `Internal server error` **after logging the full stack server-side**. Raw driver messages, stack frames, and query text never reach a client.

### Status code conventions

| Code | Used for |
|---|---|
| 400 | Shape validation, semantic input errors, failed upload verification |
| 404 | Unknown apartment/project id (including malformed UUIDs at the route level) |
| 409 | Duplicate unit number within a project; double-confirmed photo |
| 503 | Health probe when the database is unreachable |
| 500 | Anything unexpected — always logged with stack, never detailed to the client |

## Frontend consumption

The same envelope drives three different UX surfaces:

- **Server-rendered pages** — the API client throws a typed `ApiError` (status + parsed envelope). The details page converts 404s into Next's `notFound()` (real 404 page); anything else propagates to the route `error.tsx` boundary, which renders a friendly retry screen (and `reset()` re-attempts).
- **The create form** — on a 400, each `details[]` entry is mapped onto its react-hook-form field via `setError`, so server-side validation renders exactly like client-side validation, inline under the offending input. Messages that don't map to a field surface in the form-level alert.
- **The upload flow** — a storage-policy rejection (file too large despite the UI check, say) surfaces as a per-photo failure state with retry, not a page-level error; a failed confirm falls back to the form-level alert.

Two details worth calling out:

- Client-side zod validation and backend class-validator rules are intentionally aligned (same limits, same messages where sensible) — the backend remains the source of truth, the frontend just avoids a round-trip for the common case.
- The create flow is **idempotent against double submission**: once the apartment is created, retries only re-attempt photo uploads — a network hiccup can't produce duplicate listings.
