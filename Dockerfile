# syntax=docker/dockerfile:1.7
# LENS Admin: production image (static SPA served by Caddy on :80).
#
#   docker build -t lens-admin \
#     --build-arg VITE_API_URL=https://api.lenscoffee.et \
#     --build-arg VITE_WEB_URL=https://lenscoffee.et .
#   docker run -p 8080:80 lens-admin
#
# VITE_* values are compiled into the bundle, so they are build args, not runtime env.
# Defaults are the live AletCloud addresses. AletCloud builds this Dockerfile but does NOT pass
# app variables as build args, so these defaults are what production gets: change them here
# (and redeploy) when an address changes, e.g. for a custom domain.
# Listens on $PORT (set by AletCloud), 80 by default.

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
ARG VITE_API_URL=https://api.lenscofe.com
ARG VITE_WEB_URL=https://lenscofe.com
RUN test -n "$VITE_API_URL" && test -n "$VITE_WEB_URL" \
  || { echo "Build args VITE_API_URL and VITE_WEB_URL are required" >&2; exit 1; }
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_WEB_URL=${VITE_WEB_URL}
RUN npm run build

FROM caddy:2-alpine AS runner
# CSP defaults: the API this build talks to, and the object storage host from the deploy guide.
ARG VITE_API_URL=https://api.lenscofe.com
ARG VITE_WEB_URL=https://lenscofe.com
ARG STORAGE_ORIGIN=https://s3.aletcloud.com
ENV API_ORIGIN=${VITE_API_URL} \
    WEB_ORIGIN=${VITE_WEB_URL} \
    STORAGE_ORIGIN=${STORAGE_ORIGIN}
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-80}/healthz" >/dev/null || exit 1
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
