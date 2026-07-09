/**
 * Display URL for a stored photo, from its object key.
 *
 * Local/docker: relative `/storage/<key>` — a Next.js rewrite proxies it to
 * MinIO over the internal network. One URL that works for both the browser
 * and the next/image optimizer (which fetches from inside the container,
 * where `localhost:9000` would not resolve to MinIO).
 *
 * If photos are ever served from an absolute base (e.g. a CDN in front of the
 * bucket), set NEXT_PUBLIC_STORAGE_BASE_URL and URLs become absolute.
 */
const PUBLIC_STORAGE_BASE_URL = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;

export function storageUrl(key: string): string {
  if (PUBLIC_STORAGE_BASE_URL) {
    return `${PUBLIC_STORAGE_BASE_URL.replace(/\/$/, '')}/${key}`;
  }
  return `/storage/${key}`;
}
