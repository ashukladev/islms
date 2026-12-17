FROM oven/bun:1.4.2-alpine AS build

WORKDIR /app

COPY package.json bun.lock turbo.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN bun install --frozen-lockfile --ignore-scripts

COPY apps/api apps/api
COPY packages/config packages/config
COPY packages/contracts packages/contracts
COPY packages/db packages/db

RUN bun run --cwd packages/config build
RUN bun run --cwd packages/db build
RUN bun run --cwd apps/api build

FROM oven/bun:1.4.2-alpine AS runtime

ENV NODE_ENV=production

WORKDIR /app

RUN addgroup -S incepto && adduser -S incepto -G incepto \
  && mkdir -p /app/uploads \
  && chown incepto:incepto /app/uploads

COPY --from=build --chown=incepto:incepto /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=incepto:incepto /app/apps/api/package.json ./apps/api/package.json
COPY --from=build --chown=incepto:incepto /app/packages/config/dist ./packages/config/dist
COPY --from=build --chown=incepto:incepto /app/packages/config/package.json ./packages/config/package.json
COPY --from=build --chown=incepto:incepto /app/packages/config/node_modules ./packages/config/node_modules
COPY --from=build --chown=incepto:incepto /app/packages/db/dist ./packages/db/dist
COPY --from=build --chown=incepto:incepto /app/packages/db/src ./packages/db/src
COPY --from=build --chown=incepto:incepto /app/packages/db/migrations ./packages/db/migrations
COPY --from=build --chown=incepto:incepto /app/packages/db/drizzle.config.ts ./packages/db/drizzle.config.ts
COPY --from=build --chown=incepto:incepto /app/packages/db/package.json ./packages/db/package.json
COPY --from=build --chown=incepto:incepto /app/packages/db/node_modules ./packages/db/node_modules
COPY --from=build --chown=incepto:incepto /app/packages/contracts/src ./packages/contracts/src
COPY --from=build --chown=incepto:incepto /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=build --chown=incepto:incepto /app/packages/contracts/node_modules ./packages/contracts/node_modules
COPY --from=build --chown=incepto:incepto /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=incepto:incepto /app/node_modules ./node_modules
COPY --from=build --chown=incepto:incepto /app/package.json ./package.json

USER incepto

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD bun -e 'fetch("http://127.0.0.1:3001/health").then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))'

CMD ["bun", "apps/api/dist/main.js"]
