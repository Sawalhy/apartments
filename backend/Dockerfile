# ---------- deps: install everything (prisma generate runs on postinstall) ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# The Prisma schema must be present before `npm ci` — @prisma/client's
# postinstall hook generates the typed client from it.
COPY prisma ./prisma
RUN npm ci

# ---------- build: compile TypeScript, then drop dev dependencies ----------
FROM deps AS build
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build \
  && npm prune --omit=dev \
  && npx prisma generate

# ---------- runtime: minimal image, non-root user ----------
FROM node:22-alpine AS runtime
# Prisma's query engine needs OpenSSL on Alpine.
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node prisma ./prisma
COPY --chown=node:node package.json ./

USER node
EXPOSE 4000

# Apply committed migrations, then start the API. Sample-data seeding
# (SEED_ON_START) runs inside the application after boot.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
