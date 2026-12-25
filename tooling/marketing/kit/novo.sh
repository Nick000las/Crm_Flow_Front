#!/usr/bin/env bash
# Prepara (ou atualiza) os arquivos de apoio de um filme: letras, kit, GSAP e tomadas.
# Uso: bash kit/novo.sh PASTA_DO_FILME [tomada...]   (MKT_TOMADAS: pasta com os MP4 das tomadas)
set -euo pipefail
kit="$(cd "$(dirname "$0")" && pwd)"
filme="$1"; shift
mkdir -p "$filme/assets/fonts" "$filme/assets/tomadas"
cp "$kit/matiz.css" "$kit/matiz.js" "$kit/ui.css" "$kit/ui.js" "$filme/assets/"
cp "$MKT_MODULOS/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2" "$filme/assets/fonts/jakarta.woff2"
cp "$MKT_MODULOS/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2" "$filme/assets/fonts/inter.woff2"
cp "$MKT_MODULOS/gsap/dist/gsap.min.js" "$filme/assets/gsap.min.js"
# Efeitos gravados, de uso livre (MKT_SOM).
[ -d "${MKT_SOM:-}" ] && mkdir -p "$filme/assets/som" && cp "$MKT_SOM"/*.wav "$filme/assets/som/"
for t in "$@"; do ln -f "$MKT_TOMADAS/$t.mp4" "$filme/assets/tomadas/$t.mp4" 2>/dev/null || cp "$MKT_TOMADAS/$t.mp4" "$filme/assets/tomadas/$t.mp4"; cp "$MKT_TOMADAS/$t.json" "$filme/assets/tomadas/$t.json"; done
{ echo "window.TOMADAS = {"; for j in "$filme"/assets/tomadas/*.json; do [ -f "$j" ] && printf '"%s": %s,\n' "$(basename "$j" .json)" "$(cat "$j")"; done; echo "};"; } > "$filme/assets/tomadas.js"
