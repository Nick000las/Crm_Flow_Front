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
# O tempo real monta `new URL(VITE_API_URL)`: caminho relativo como "/api" o desliga.
RUN case "$VITE_API_URL" in \
    https://*) ;; \
    *) echo 'VITE_API_URL tem de ser absoluta e https' >&2; exit 1 ;; \
  esac \
  && pnpm build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
