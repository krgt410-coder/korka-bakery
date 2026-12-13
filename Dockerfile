# syntax=docker/dockerfile:1

# ─── PocketBase: отдельный слой, чтобы не тащить curl/unzip в финальный образ ──
FROM alpine:3.20 AS pocketbase
ARG PB_VERSION=0.23.12
ARG TARGETARCH
RUN apk add --no-cache curl unzip \
 && case "$TARGETARCH" in \
      arm64) PB_ARCH=arm64 ;; \
      *)     PB_ARCH=amd64 ;; \
    esac \
 && curl -fsSL -o /tmp/pb.zip \
      "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${PB_ARCH}.zip" \
 && mkdir -p /out \
 && unzip -o /tmp/pb.zip pocketbase -d /out \
 && chmod +x /out/pocketbase \
 && rm -f /tmp/pb.zip

# ─── Сборка сайта ────────────────────────────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# SITE_URL нужен на этапе сборки для canonical, OG и карты сайта.
ARG SITE_URL=https://korka.bakery
ENV SITE_URL=$SITE_URL
RUN npm run build

# Оставляем только production-зависимости и копируем их в рантайм как есть:
# так гарантированно сохраняются нативные бинарники для нужной платформы.
RUN npm prune --omit=dev

# ─── Запуск ──────────────────────────────────────────────────────────────
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4321 \
    ENABLE_PB=1 \
    POCKETBASE_URL=http://127.0.0.1:8090 \
    PB_DATA_DIR=/app/pocketbase/pb_data

COPY --from=pocketbase /out/pocketbase /app/pocketbase/pocketbase
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

COPY package.json ./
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
