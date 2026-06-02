# ---------- base ----------
FROM node:20-slim AS base
WORKDIR /app

# جلوگیری از prompt و رفتارهای اضافی
ENV DEBIAN_FRONTEND=noninteractive

# ---------- deps ----------
FROM base AS deps
ENV NPM_CONFIG_REGISTRY=https://package-mirror.liara.ir/repository/npm/
COPY package*.json ./
RUN sed -i 's#https://mirror-npm.runflare.com/#https://package-mirror.liara.ir/repository/npm/#g' package-lock.json \
  && npm ci --no-audit --no-fund

# ---------- build ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- runner ----------
FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV NEXT_TELEMETRY_DISABLED=1

# فقط خروجی standalone
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# امنیت بهتر
RUN useradd -m nextjs && chown -R nextjs:nextjs /app
USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
