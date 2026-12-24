#!/usr/bin/env bash
# Ambiente da demonstração, só nesta máquina e só com dados fictícios. Nunca lê o .env do projeto:
# o back roda de uma cópia sem .env, com as variáveis montadas aqui, e sem saída para a internet.
#
#   demonstracao.sh preparar         contêineres, cópia do back, build do front e as empresas e1 a e8
#   demonstracao.sh mais PARTES      acrescenta partes (EMPRESAS="e2 e6" limita quais recebem)
#   demonstracao.sh subir | parar    liga e desliga os processos, sem perder os dados
#   demonstracao.sh apagar           para tudo e remove os contêineres, com os dados
#
# Partes, nesta ordem: kanban,agenda (já no preparar), comercial, configuracoes, atendimento,
# acabamento. `comercial` entra uma vez só por empresa e antes de `atendimento`.
set -euo pipefail

SEMENTE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ORIGEM_FRONT="$(cd "$SEMENTE/../../.." && pwd)"
ORIGEM_BACK="${MKT_BACK:-$ORIGEM_FRONT/../Crm_Flow_Back}"
: "${MKT_DEMO:?Defina MKT_DEMO: a pasta de trabalho da demonstração, fora do repositório}"

BACK="$MKT_DEMO/back"
SESSOES="$MKT_DEMO/sessoes"
PIDS="$MKT_DEMO/pids"
LOGS="$MKT_DEMO/logs"
PG=matiz-demo-pg
RD=matiz-demo-redis
BANCO=matiz_demo
API=http://127.0.0.1:3490
APP=http://127.0.0.1:4490
EMPRESAS="${EMPRESAS:-e1 e2 e3 e4 e5 e6 e7 e8}"
export SEMENTE API SESSOES MKT_DEMO

mkdir -p "$SESSOES" "$PIDS" "$LOGS"

# Chaves sorteadas nesta máquina: só servem para esta demonstração.
if [ ! -f "$MKT_DEMO/segredos.sh" ]; then
  for nome in JWT_SECRET JWT_REFRESH_SECRET FORMS_TOKEN_KEY AGENDA_LINK_TOKEN_KEY CANAL_TOKEN_KEY; do
    echo "$nome='$(openssl rand -base64 32)'"
  done >"$MKT_DEMO/segredos.sh"
fi
. "$MKT_DEMO/segredos.sh"

if [ ! -f "$MKT_DEMO/meta-certificado.pem" ]; then
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 365 \
    -subj /CN=127.0.0.1 -addext subjectAltName=IP:127.0.0.1 \
    -keyout "$MKT_DEMO/meta-chave.pem" -out "$MKT_DEMO/meta-certificado.pem" 2>/dev/null
fi

# `env -i`: nenhuma variável do terminal passa para o back.
no_back() {
  (cd "$BACK" && exec env -i PATH="$PATH" HOME="$HOME" TZ=UTC \
    NODE_ENV=production APP_NAME=matiz-demo HOST=127.0.0.1 PORT=3490 \
    DATABASE_URL="postgresql://neondb_owner:descartavel@127.0.0.1:55990/$BANCO" \
    TENANT_DATABASE_URL="postgresql://app_tenant:ci_local_dev_only_change_me@127.0.0.1:55990/$BANCO" \
    REDIS_URL=redis://127.0.0.1:55991/0 SOCKET_REDIS_PREFIX=matiz-demo:socket.io \
    CORS_ORIGIN="$APP" FRONTEND_URL="$APP" JWT_SECRET="$JWT_SECRET" \
    JWT_REFRESH_SECRET="$JWT_REFRESH_SECRET" FORMS_TOKEN_KEY="$FORMS_TOKEN_KEY" \
    AGENDA_LINK_TOKEN_KEY="$AGENDA_LINK_TOKEN_KEY" CANAL_TOKEN_KEY="$CANAL_TOKEN_KEY" \
    KANBAN_EMAIL_ENABLED=false WHATSAPP_APP_SECRET=segredo-falso-da-demo \
    WHATSAPP_VERIFY_TOKEN=verificacao-falsa WHATSAPP_GRAPH_URL=https://127.0.0.1:3491/v23.0 \
    NODE_EXTRA_CA_CERTS="$MKT_DEMO/meta-certificado.pem" IA_BASE_URL=http://127.0.0.1:3492/v1 \
    IA_API_KEY=chave-falsa IA_MODELO=gpt-4o-mini IA_MODELO_EMBEDDINGS=text-embedding-3-small \
    "$@")
}
sem_rede() { no_back node --import "$MKT_DEMO/bloqueio-de-rede.mjs" "$@"; }

iniciar() { # nome comando...
  local nome="$1"
  shift
  if [ -f "$PIDS/$nome" ] && kill -0 "$(cat "$PIDS/$nome")" 2>/dev/null; then return; fi
  "$@" >"$LOGS/$nome.log" 2>&1 </dev/null &
  echo $! >"$PIDS/$nome"
  disown
}

esperar() {
  for _ in $(seq 120); do
    if curl -sfo /dev/null "$1"; then return; fi
    sleep 0.5
  done
  echo "Sem resposta: $1 (veja $LOGS)" >&2
  return 1
}

subir() {
  docker start "$PG" "$RD" >/dev/null
  until docker exec "$PG" pg_isready -q -h 127.0.0.1 -U neondb_owner; do sleep 0.5; done
  iniciar servicos-falsos node "$SEMENTE/servicos-falsos.js" --meta 3491 --ia 3492 --api "$API" \
    --certificados "$MKT_DEMO"
  iniciar api sem_rede src/api/server.js
  esperar "$API/health"
  for fila in crm kanban agenda atendimento; do
    iniciar "worker-$fila" sem_rede "src/workers/$fila.worker.js"
  done
  iniciar app env -C "$ORIGEM_FRONT" E2E_API_URL="$API" node node_modules/vite/bin/vite.js preview \
    --config e2e-real/vite.config.js --outDir "$MKT_DEMO/app" --host 127.0.0.1 --port 4490 --strictPort
  esperar "$APP"
}

parar() {
  for arquivo in "$PIDS"/*; do
    [ -f "$arquivo" ] || continue
    local pid
    pid="$(cat "$arquivo")"
    local alvos
    alvos="$(pgrep -P "$pid" || true) $pid"
    kill $alvos 2>/dev/null || true
    # Um worker pode esperar a fila e não sair: depois de 5 s, encerra à força.
    for _ in $(seq 25); do
      kill -0 $alvos 2>/dev/null || break
      sleep 0.2
    done
    kill -9 $alvos 2>/dev/null || true
    rm "$arquivo"
  done
}

semear() { # continuar(0|1) partes
  export CONTINUAR="$1" PARTES="$2"
  tr ' ' '\n' <<<"$EMPRESAS" | xargs -P 4 -I{} env DEMO_EQUIPE={} DEMO_CONTINUAR="$CONTINUAR" sh -c '
    if node "$SEMENTE/semear.js" "$API" "$SESSOES/empresa-{}.json" "$SESSOES/{}.json" "$PARTES" \
      >"$SESSOES/{}.log" 2>&1
    then echo "{} pronta"
    else echo "{} falhou:"; tail -5 "$SESSOES/{}.log"; exit 1
    fi'
}

preparar() {
  if docker inspect "$PG" >/dev/null 2>&1; then
    echo "A demonstração já existe: use subir, ou apagar para recomeçar." >&2
    exit 1
  fi

  rsync -a --delete --exclude '.env*' --exclude .git "$ORIGEM_BACK/" "$BACK/"
  cp "$SEMENTE/criar-empresa.js" "$BACK/"
  cp "$ORIGEM_FRONT/e2e-real/infra/bloqueio-de-rede.js" "$MKT_DEMO/bloqueio-de-rede.mjs"

  env -C "$ORIGEM_FRONT" VITE_API_URL=/api node node_modules/vite/bin/vite.js build \
    --config e2e-real/vite.config.js --outDir "$MKT_DEMO/app" --emptyOutDir >"$LOGS/build.log" 2>&1

  docker run -d --name "$PG" -p 127.0.0.1:55990:5432 -e TZ=UTC -e POSTGRES_USER=neondb_owner \
    -e POSTGRES_PASSWORD=descartavel -e POSTGRES_DB="$BANCO" pgvector/pgvector:0.8.2-pg18 \
    -c fsync=off -c synchronous_commit=off -c max_connections=300 >/dev/null
  docker run -d --name "$RD" -p 127.0.0.1:55991:6379 redis:7-alpine >/dev/null
  until docker exec "$PG" pg_isready -q -h 127.0.0.1 -U neondb_owner; do sleep 0.5; done
  no_back node node_modules/prisma/build/index.js migrate deploy >"$LOGS/migrations.log" 2>&1

  for empresa in $EMPRESAS; do
    (cd "$SEMENTE" && DEMO_EQUIPE=$empresa node --input-type=module -e "
      import { EMPRESA, EQUIPE, SENHA } from './equipe.js';
      console.log(JSON.stringify({ empresa: EMPRESA, equipe: EQUIPE, senha: SENHA }));") |
      sem_rede criar-empresa.js >"$SESSOES/empresa-$empresa.json"
  done

  subir
  semear 0 kanban,agenda
  echo "Pronto: $APP"
}

case "${1:-}" in
  preparar | subir | parar) "$1" ;;
  mais) semear 1 "${2:?Diga as partes, por exemplo: mais comercial}" ;;
  apagar)
    parar
    docker rm -fv "$PG" "$RD"
    ;;
  *)
    sed -n '2,11p' "${BASH_SOURCE[0]}"
    exit 1
    ;;
esac
