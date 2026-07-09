# Search & filter — from URL to SQL

The bonus requirement: search the listing by **unit name, unit number, or project**. This implementation adds filters (project, minimum bedrooms, price range, status) and sorting on top, because they share the same machinery.

## State lives in the URL

`/?q=palm&beds=2&sort=price_asc&page=2` *is* the search state. No client store, no context — the URL is the single source of truth.

What this buys:

- **Shareable and bookmarkable** results; back/forward just works
- **Server-renderable**: the listing page reads `searchParams` and renders the right results on first paint — search results are crawlable HTML
- **Refresh-proof**: reload reproduces the exact view

The (client) filter bar's only job is *writing* the URL: text inputs debounce 400 ms, selects apply immediately, and any change resets `page`. Updates run inside a React transition, so current results remain visible (with a pending spinner) while the server re-renders — typing never flashes the page blank. The frontend parses params tolerantly: `?beds=banana` degrades to "any" rather than erroring.

## The API contract

```
GET /api/v1/apartments
  ?search=palm          — one term, matched against all three targets
  &projectId=<uuid>     — filter to a project
  &minBedrooms=2        — "2+ beds"
  &minPrice=&maxPrice=  — inclusive range
  &status=AVAILABLE
  &sort=newest|price_asc|price_desc
  &page=1&pageSize=12   — capped at 50
```

One `search` parameter (not per-field parameters) because that matches the product: a person types one thing — "B2-14", "palm", "Zed" — and expects hits from whichever field it belongs to. Everything is validated by DTO: unknown params are rejected, `sort` is a whitelist enum, numbers are range-checked.

## The query

The Prisma `where` composes an OR across the three search targets with AND-ed filters:

```ts
{
  OR: [
    { unitName:   { contains: search, mode: 'insensitive' } },
    { unitNumber: { contains: search, mode: 'insensitive' } },
    { project: { is: { name: { contains: search, mode: 'insensitive' } } } },
  ],
  projectId, bedrooms: { gte: minBedrooms }, price: { gte, lte }, status,
}
```

— i.e. case-insensitive `ILIKE '%term%'` in Postgres, with the project name reached through the foreign key (normalized schema paying off: "project" search is a join, not a denormalized string copy).

Count + page are fetched in one transaction; ordering always ends with an `id` tie-breaker so identical prices/dates cannot shuffle between pages.

## Honest scaling notes

Choices that are right at catalogue scale, and what changes when scale changes:

1. **`%term%` cannot use a B-tree index** (leading wildcard) — at thousands of rows a scan is microseconds, so this is correct-by-simplicity. First upgrade, no application changes: a `pg_trgm` GIN index per searched column makes substring `ILIKE` index-backed.
2. **Ranking/typo-tolerance** — when "search quality" becomes a feature, move to Postgres full-text (`tsvector` + `websearch_to_tsquery`, ranked) — still zero new infrastructure.
3. **Dedicated engines** (OpenSearch/Meilisearch/Typesense) only earn their operational cost with faceting, cross-entity relevance, or analytics needs.
4. The indexes that matter now are the **filter/sort** ones (`price`, `createdAt`, the `projectId` FK) — they keep pagination ordered scans cheap.
