# syntax=docker/dockerfile:1
FROM node:22-trixie-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json package-lock.json ./
# Paketlarda har tizim uchun tayyor dastur bor: örnatish skriptlari kerak emas,
# aks holda npm better-sqlite3'ni noldan yig'moqchi böladi.
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts
COPY . .
RUN BUILD_STANDALONE=1 npm run build && npm run build:scripts

FROM base
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# Migratsiya va admin hisobi uchun buyruqlar: bitta faylga yig'ilgan.
COPY --from=build /app/dist/scripts ./scripts
COPY --from=build /app/drizzle ./drizzle
# Kod root'niki, sayt uni özgartira olmaydi. Yoziladigan joylar: baza va kesh.
RUN for dir in data .next/cache .next/server/route-cache; do \
      mkdir -p "$dir" && chown node:node "$dir"; \
    done
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/uz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Yangi versiya ochilishidan oldin baza unga moslanadi.
CMD ["sh", "-c", "node scripts/migrate.js && exec node server.js"]
