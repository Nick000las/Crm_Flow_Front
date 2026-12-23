#!/usr/bin/env bash
# Valida rapidamente os arquivos passados como argumento (ou detectados via git status):
# executa ESLint autofix, Prettier, ESLint estrito (--max-warnings=0) e testes relacionados.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT_DIR"

if [ "$#" -gt 0 ]; then
  FILES=("$@")
elif git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  FILES=()
  while IFS= read -r line; do
    [ -n "$line" ] && FILES+=("$line")
  done < <(git status --porcelain | awk '{print $NF}' | grep -E '\.(js|jsx|css|md|json)$' || true)
else
  echo "Informe os caminhos dos arquivos a validar como argumentos (git indisponível neste ambiente)."
  exit 1
fi

if [ "${#FILES[@]}" -eq 0 ]; then
  echo "Nenhum arquivo alterado encontrado para validar."
  exit 0
fi

JS_FILES=()
EXISTING_FILES=()
TEST_FILES=()

for f in "${FILES[@]}"; do
  [ -f "$f" ] || continue
  EXISTING_FILES+=("$f")

  case "$f" in
    *.js|*.jsx)
      JS_FILES+=("$f")
      if [[ "$f" == *.test.js ]]; then
        TEST_FILES+=("$f")
      else
        CANDIDATE="${f%.*}.test.js"
        [ -f "$CANDIDATE" ] && TEST_FILES+=("$CANDIDATE")
      fi
      ;;
  esac
done

if [ "${#JS_FILES[@]}" -gt 0 ]; then
  ./node_modules/.bin/eslint --fix "${JS_FILES[@]}"
fi

if [ "${#EXISTING_FILES[@]}" -gt 0 ]; then
  ./node_modules/.bin/prettier --write "${EXISTING_FILES[@]}"
fi

if [ "${#JS_FILES[@]}" -gt 0 ]; then
  ./node_modules/.bin/eslint --max-warnings=0 "${JS_FILES[@]}"
fi

if [ "${#TEST_FILES[@]}" -gt 0 ]; then
  node --test "${TEST_FILES[@]}"
fi

echo "Validação rápida concluída (${#EXISTING_FILES[@]} arquivo(s))."
