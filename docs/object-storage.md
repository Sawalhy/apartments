# Photo storage — object storage via MinIO

Apartment photos are kept in **object storage**, accessed through the **S3 API** — the de-facto industry standard that essentially every object store (MinIO, Cloudflare R2, DigitalOcean Spaces, Backblaze B2, AWS S3) speaks. This project runs [MinIO](https://min.io), an open-source S3-compatible server, as a container in docker-compose. So the whole stack — uploads included — runs locally with no cloud account, while the code uses the same standard S3 client and upload pattern a production object store would.

## The upload flow

Files go **directly from the browser to object storage**. The API issues permission (a presigned POST policy), verifies the result, and records metadata — it never handles the file bytes.

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Backend API
    participant S3 as MinIO (S3 API)

    B->>API: POST /apartments (listing fields)
    API-->>B: 201 apartment { id }
    B->>API: POST /apartments/:id/images/presign (name, type, size per file)
    Note over API: validates type allow-list, size, photo count
    API-->>B: presigned POST policies (url + signed fields, 5-min expiry)
    B->>S3: multipart/form-data POST (policy fields + file)
    Note over S3: policy itself enforces content-length-range + content-type
    S3-->>B: 204 stored
    B->>API: POST /apartments/:id/images/confirm (keys)
    API->>S3: HEAD each object
    Note over API: verifies existence, size, content type
    API-->>B: 200 apartment details (with image records)
```

### Why presigned **POST** (not PUT, not proxy-through-API)

| Option | Verdict |
|---|---|
| Proxy bytes through the API | Simple, but every photo consumes API bandwidth/memory; scales worst; nothing about it is more secure |
| Presigned PUT | Standard, but the signature cannot bind the body size — a client could upload 500 MB against a "5 MB" URL |
| **Presigned POST policy** | The signed policy document includes `content-length-range` and an exact `Content-Type` condition — **storage itself rejects violations**, even from a client that bypasses the UI |

Presigned uploads are the standard pattern for user file uploads precisely because they keep large payloads off the application server while remaining secure.

### Defense in depth for limits

1. **Client pre-check** (UX) — oversized/wrong-type files are rejected before any network call
2. **DTO validation on presign** — MIME allow-list (`image/jpeg`, `image/png`, `image/webp`), declared size ≤ `MAX_IMAGE_SIZE_MB`, per-apartment photo cap
3. **The POST policy** (hard enforcement) — size range and content type are conditions of the signature; expired after 5 minutes
4. **HEAD verification on confirm** — a database record is only created after the backend confirms the object's real size and content type in storage

Object keys are **server-generated** (`apartments/{apartmentId}/{uuid}.{ext}`) — client file names are display-only metadata. Confirm additionally rejects keys outside the apartment's own prefix, so an upload for one apartment can never be attached to another.

## The two containerization traps (and how they're handled)

These are the classic pitfalls of running S3-compatible storage inside Docker; both are solved structurally here.

**1. Presigned URLs must be signed against the host the browser will use.**
A SigV4 signature covers the request host. Signing against the *internal* endpoint (`http://minio:9000`) produces URLs the browser cannot reach — and rewriting the host afterwards breaks the signature. The `StorageService` therefore keeps **two S3 clients**: an internal one (HEAD checks, seeding) and a signing one bound to `S3_PUBLIC_ENDPOINT` (`http://localhost:9000` locally).

**2. The next/image optimizer fetches from inside the frontend container.**
Photo `src`s like `http://localhost:9000/...` fail there — `localhost` is the container itself, not MinIO. The API therefore returns each image's stable **key**, and the frontend builds display URLs through its own rewrite (`/storage/<key>` → `http://minio:9000/<bucket>/<key>` over the Docker network). One relative URL that is valid from the browser *and* from the optimizer, with no CORS.

## Why the database stores keys, not URLs

`ApartmentImage.s3Key` is the persisted identifier; URLs are derived at read time (API responses include a convenience `url`, the frontend renders from `key`). Endpoints and bucket names can change; keys do not. Nothing about serving photos requires a data migration.

## Local setup is automatic

On boot, when pointed at a custom endpoint (MinIO), `StorageService` creates the bucket if missing and applies an anonymous-read policy on it, so photo URLs work immediately with zero manual setup. MinIO also allows cross-origin uploads by default, so browser POST uploads need no extra CORS configuration locally. The MinIO console (http://localhost:9001) is handy for eyeballing uploaded objects.

## Orphaned uploads (known gap, by design)

If a browser uploads successfully but never calls confirm (tab closed), an object exists with no database record. Impact: storage cost only — unconfirmed objects are never shown. The fix, deliberately not built for this assignment: an object-storage lifecycle rule expiring objects under a temporary prefix, or a periodic sweep deleting storage keys with no matching `ApartmentImage` row older than some cutoff.

## Configuration reference

| Variable | Meaning |
|---|---|
| `S3_ENDPOINT` | Internal storage endpoint (`http://minio:9000` in compose) |
| `S3_PUBLIC_ENDPOINT` | Browser-reachable endpoint presigned POSTs are signed against (defaults to `S3_ENDPOINT`) |
| `S3_BUCKET` / `S3_REGION` | Bucket name / region (region is required for SigV4 signing) |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | Credentials (the MinIO root user) |
| `S3_FORCE_PATH_STYLE` | `true` for MinIO (path-style URLs: `endpoint/bucket/key`) |
| `MAX_IMAGE_SIZE_MB` / `MAX_IMAGES_PER_APARTMENT` | Upload limits enforced across all four defense layers |

> The config is named `S3_*` because S3 is the *protocol* being spoken, not a dependency on AWS. Pointing at a different S3-compatible provider would be a change of these values only — no code changes.
