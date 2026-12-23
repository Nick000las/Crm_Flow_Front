# Front compilado e servido pelo Caddy, que também é o proxy da API. Uso:
# deploy/compose.prod.yaml, no repositório do back.
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@11.8.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
# Opcionais: sem o DSN, o monitoramento de erros nem entra no build.
ARG VITE_SENTRY_DSN
ENV VITE_SENTRY_DSN=$VITE_SENTRY_DSN
ARG VITE_VERSAO
ENV VITE_VERSAO=$VITE_VERSAO
# URL https ou caminho na mesma origem (ex.: "/api", que o Caddyfile atende).
RUN case "$VITE_API_URL" in \
    //*) echo 'VITE_API_URL sem esquema' >&2; exit 1 ;; \
    https://*|/?*) ;; \
    *) echo 'VITE_API_URL tem de ser https ou um caminho como /api' >&2; exit 1 ;; \
  esac \
  && pnpm build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
