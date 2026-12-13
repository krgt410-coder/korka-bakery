# syntax=docker/dockerfile:1

# ─── Сборка ──────────────────────────────────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# SITE_URL нужен на этапе сборки для canonical/OG и карты сайта.
ARG SITE_URL=https://korka.bakery
ENV SITE_URL=$SITE_URL
RUN npm run build

# ─── Запуск ──────────────────────────────────────────────────────────────
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4321 \
    POCKETBASE_URL=http://127.0.0.1:8090 \
    PB_DATA_DIR=/app/pocketbase/pb_data

RUN apk add --no-cache curl unzip

# PocketBase: бинарник рядом с сайтом, чтобы поднять оба процесса из одного образа.
ARG PB_VERSION=0.23.12
RUN curl -fsSL -o /tmp/pb.zip \
      "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" \
 && mkdir -p /app/pocketbase \
 && unzip -o /tmp/pb.zip -d /app/pocketbase \
 && rm /tmp/pb.zip \
 && chmod +x /app/pocketbase/pocketbase \
 && /app/pocketbase/pocketbase --version

# Только production-зависимости: SSR-сервер Astro не требует dev-инструментов.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY pocketbase/pb_hooks ./pocketbase/pb_hooks
COPY pocketbase/pb_schema.json ./pocketbase/pb_schema.json
COPY pocketbase/pb_seed.json ./pocketbase/pb_seed.json
COPY pocketbase/seed.mjs ./pocketbase/seed.mjs
COPY scripts ./scripts
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh /app/pocketbase/pocketbase \
 && mkdir -p /app/pocketbase/pb_data \
 && chown -R node:node /app

EXPOSE 4321

USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4321)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/app/docker-entrypoint.sh"]
