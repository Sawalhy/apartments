# ---------- deps ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- build ----------
FROM deps AS build
# Rewrite destinations are evaluated at build time and baked into the
# standalone output (see next.config.ts). Defaults match docker-compose's
# service names; compose passes them explicitly so overrides stay in sync.
ARG INTERNAL_API_URL=http://backend:4000
ARG INTERNAL_STORAGE_URL=http://minio:9000/apartment-images
ENV INTERNAL_API_URL=$INTERNAL_API_URL \
    INTERNAL_STORAGE_URL=$INTERNAL_STORAGE_URL \
    NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm run build

# ---------- runtime: Next standalone server, non-root user ----------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

USER node
EXPOSE 3000
CMD ["node", "server.js"]
