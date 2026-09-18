# ─── Dependencies stage ─────────────────────────────────────────────
FROM node:22-alpine AS deps

WORKDIR /app

RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json ./
RUN npm ci

# ─── Build stage ────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# ── متغیرهای build-time ───────────────────────────────────────────
# هرچه با NEXT_PUBLIC_ شروع شود در زمان build داخل باندل inline می‌شود،
# پس باید همینجا و نه در runtime داده شود.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_API_LOCAL_URL
ARG BUILD_ID=rekar-stable-build

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_API_LOCAL_URL=$NEXT_PUBLIC_API_LOCAL_URL \
    BUILD_ID=$BUILD_ID \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# ─── Runtime stage ──────────────────────────────────────────────────
FROM node:22-alpine AS runner

RUN apk add --no-cache tzdata wget && \
    cp /usr/share/zoneinfo/Asia/Tehran /etc/localtime && \
    echo "Asia/Tehran" > /etc/timezone && \
    addgroup -g 1001 -S nodejs && \
    adduser -u 1001 -S nextjs -G nodejs

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# خروجی standalone؛ server.js و node_modules لازم را خودش همراه دارد
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/ || exit 1

CMD ["node", "server.js"]
