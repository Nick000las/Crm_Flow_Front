#!/usr/bin/env bash
# Exporta a versão final de Reels, com capa, para docs/marketing/reels.
# Uso: bash kit/entregar.sh NN-nome [NN-nome...]
# Variáveis: MKT_MODULOS (npm), MKT_SOM (efeitos), MKT_TRILHAS (músicas), MKT_PYTHON. Ver LEIAME.md.
set -euo pipefail
kit="$(cd "$(dirname "$0")" && pwd)"
oficina="$(dirname "$kit")"
saida="$oficina/../../docs/marketing/reels"
export MKT_MODULOS="${MKT_MODULOS:-$oficina/node_modules}"
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
mkdir -p "$saida"
for nome in "$@"; do
  filme="$oficina/filmes/$nome"
  bash "$kit/novo.sh" "$filme"
  (cd "$filme" && npx --yes hyperframes@0.10.69 render --quality delivery -o entrega.mp4)
  "${MKT_PYTHON:-python3}" -I "$kit/finalizar.py" "$filme/entrega.mp4" "$saida/$nome.mp4" "$filme" "$MKT_TRILHAS"
  node "$kit/arte.mjs" "$filme/capa.html" "$saida" "$nome"
done
