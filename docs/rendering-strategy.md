# Rendering strategy — what runs where, and why

Next.js App Router splits rendering per **component**, not per page. The rule used throughout this app:

> **Server by default. Client only where the user interacts.**

## The map

| Surface | Rendering | Why |
|---|---|---|
| Listing page shell (`/`) | **Server Component**, dynamic per request | Reads `searchParams` (the source of truth for search/filter/page); crawlable HTML; fast first paint |
| Results grid | **Server Component behind its own `<Suspense>`** | The only data-dependent part of the page — isolate its latency so the shell never waits for it |
| Search & filter bar | **Client Component** | Typing, debouncing, selects — inherently interactive; writes state to the URL |
| Details page (`/apartments/[id]`) | **Server Component**, dynamic | SEO-critical (`generateMetadata` emits real `<title>`/description); shareable |
| Photo gallery | **Client Component** | Active image state, keyboard navigation |
| Add-apartment page shell | **Server Component** | Fetches project options server-side |
| The form itself | **Client Component** | Validation feedback, file previews, upload progress, multi-step submit |
| Error/404/loading surfaces | `error.tsx` (client, per Next's contract), `not-found.tsx`, `loading.tsx` | Route-level UX guarantees |

Everything above the interactive leaves ships **zero JavaScript** — a Server Component contributes HTML and a compact RSC payload, not bundle bytes. The client bundle contains the search bar, the gallery, the form, and the ~12-component design system they use; cards, pagination, page layouts add nothing.

## How a search actually flows

1. You type "palm" → the (client) search bar debounces 400 ms, then writes `?q=palm` with `router.replace` inside a **transition**
2. The router re-requests the route; on the server, the listing page re-renders from the new `searchParams` and queries the API
3. Because the update is a transition, the **current results stay on screen** (the bar shows a small spinner) until the new tree streams in — no flash to a blank state
4. Back/forward, reload, and sharing the URL all reproduce the exact same results — state lives in the URL, not in component memory

## Streaming, Suspense, and loading states

The listing page renders as a **stream**:

- On first navigation, `loading.tsx` appears instantly (skeleton of the hero, filter bar, and grid) while the server renders.
- The page itself wraps the results grid in `<Suspense>` **keyed by the query**. The shell — heading, search bar — flushes first; the grid's skeleton occupies its slot; when the API responds, the grid's HTML streams into place. The user never stares at a blank viewport because one fetch is slow.
- The details route has its own `loading.tsx` skeleton mirroring its final layout (gallery block + info card), so the transition feels stable rather than jumpy.

Two subtleties worth knowing:

- The Suspense `key` matters: changing it on every query change guarantees a fresh boundary per search on hard navigations, while client-side transitions still keep old content visible (React holds the previous tree during a transition).
- `error.tsx` boundaries catch render/fetch failures per route segment, so an API outage degrades to a friendly retry screen instead of a white page.

## Caching and data freshness

All API fetches use `cache: 'no-store'`: listings are live inventory — price and availability must reflect the database *now*, and correctness beats a cached render here. What is still cached: the build output itself, fonts, optimized images, and static assets. React's `cache()` deduplicates the details fetch shared by `generateMetadata` and the page body (one API call per request, not two).

If read traffic ever justified it, the dial is one line: `next: { revalidate: 30 }` on the listing fetch trades ≤30 s of staleness for a large drop in API load. Documented rather than enabled — freshness is the right default for a demo with writes.

## What Next.js contributes to performance here

- **Streaming SSR + RSC:** HTML starts flowing before data finishes; server-only code and dependencies never enter the client bundle
- **Automatic code splitting:** each route loads only its own client components — the form's validation stack never loads on the listing page
- **`next/image`:** responsive `srcset` from the `sizes` hints, lazy loading below the fold, modern format negotiation (WebP/AVIF), `priority` reserved for the details page's hero image; correct dimensions prevent layout shift
- **`next/font`:** Fraunces and Inter are self-hosted at build time with size-adjusted fallbacks — no third-party font request, no flash of unstyled text, no CLS
- **`<Link>` prefetching:** viewport-visible cards prefetch their route, so opening a listing feels instant
- **Standalone output:** the Docker image contains a minimal traced server bundle, not `node_modules`

## Server-side data path (a Docker detail)

Server Components fetch the backend over the **internal Docker network** (`http://backend:4000`) — one hop, no proxy. The browser's calls go through same-origin rewrites (`/api/*`, `/storage/*`), which eliminates CORS and keeps internal hostnames out of the client. The rewrite table is baked at build time (standalone output), which is why docker-compose passes the internal URLs as build args.
