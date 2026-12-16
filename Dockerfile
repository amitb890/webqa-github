# The Webqa app (website + API + test runner) as one image. Built from this folder:
#   docker build -t webqa-web .
# Used by deploy/docker-compose.yml. Migrations run from the same image (see the "migrate" service there).

FROM node:22.24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Install with only the package files first, so this layer is cached when only code changes.
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY packages/checks/package.json packages/checks/
COPY packages/config/package.json packages/config/
COPY packages/db/package.json packages/db/
COPY packages/discovery/package.json packages/discovery/
COPY packages/exports/package.json packages/exports/
COPY packages/validation/package.json packages/validation/
RUN npm ci
COPY . .
# The public address is built into the pages (canonical links, Open Graph).
ARG NEXT_PUBLIC_SITE_URL=https://webqa.co
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
# 1 on a test address (new.webqa.co): every page is sent with "X-Robots-Tag: noindex" (see apps/web/next.config.ts).
ARG WEBQA_NOINDEX=
ENV WEBQA_NOINDEX=$WEBQA_NOINDEX
RUN npm run build

FROM node:22.24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm", "start"]
