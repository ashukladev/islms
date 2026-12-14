FROM oven/bun:1.4.2-alpine AS deps

WORKDIR /app

COPY package.json bun.lock turbo.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN bun install --frozen-lockfile --ignore-scripts

FROM deps AS build

ARG SITE_URL=http://localhost:3000
ARG API_PROXY_URL=http://127.0.0.1:3001
ENV SITE_URL=${SITE_URL}
ENV API_PROXY_URL=${API_PROXY_URL}
ENV NEXT_TELEMETRY_DISABLED=1

COPY . .

RUN bun run --cwd packages/config build
RUN bun run --cwd apps/web build

FROM node:24-alpine AS runtime

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

WORKDIR /app

RUN addgroup --system incepto && adduser --system --ingroup incepto incepto

COPY --from=build --chown=incepto:incepto /app/apps/web/.next/standalone ./
COPY --from=build --chown=incepto:incepto /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=incepto:incepto /app/apps/web/public ./apps/web/public

USER incepto

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e 'fetch("http://127.0.0.1:3000/").then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))'

CMD ["node", "apps/web/server.js"]
