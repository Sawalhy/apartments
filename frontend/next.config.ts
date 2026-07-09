import type { NextConfig } from 'next';

/**
 * Rewrite destinations are read at BUILD time (they are baked into the
 * standalone output). The defaults match the docker-compose service names;
 * docker-compose passes them explicitly as build args, and local `npm run dev`
 * overrides them via .env.local (see .env.example).
 */
const INTERNAL_API_URL = process.env.INTERNAL_API_URL ?? 'http://backend:4000';
const INTERNAL_STORAGE_URL =
  process.env.INTERNAL_STORAGE_URL ?? 'http://minio:9000/apartment-images';

/**
 * When photos are served from an absolute public URL (e.g. a CDN in front of
 * object storage), next/image needs the host allow-listed. With the default
 * same-origin /storage proxy no allow-list entry is required.
 */
const publicStorageBaseUrl = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;
const remotePatterns = [];
if (publicStorageBaseUrl) {
  const url = new URL(publicStorageBaseUrl);
  remotePatterns.push({
    protocol: url.protocol.replace(':', '') as 'http' | 'https',
    hostname: url.hostname,
    ...(url.port ? { port: url.port } : {}),
    pathname: `${url.pathname.replace(/\/$/, '')}/**`,
  });
}

const nextConfig: NextConfig = {
  // Minimal self-contained server bundle for the Docker runtime image.
  output: 'standalone',
  images: { remotePatterns },
  async rewrites() {
    return [
      // Browser → backend API, same-origin (no CORS anywhere).
      { source: '/api/:path*', destination: `${INTERNAL_API_URL}/api/:path*` },
      // Browser & image optimizer → object storage, over the internal network.
      { source: '/storage/:path*', destination: `${INTERNAL_STORAGE_URL}/:path*` },
    ];
  },
};

export default nextConfig;
