#!/usr/bin/env bash
# 江戸前 Edomae: types (TypeScript reads the JSDoc) and lint (ESLint) over js/ and tools/. Run: bash edomae/tools/lint.sh
# The tools are pinned and kept outside the repository (no package.json, no node_modules here): the first run fetches them.
set -euo pipefail
cd "$(dirname "$0")/.."
KIT="${EDOMAE_LINT:-${TMPDIR:-/tmp}/edomae-lint-1}"
[ -x "$KIT/node_modules/.bin/tsc" ] && [ -x "$KIT/node_modules/.bin/eslint" ] && [ -d "$KIT/node_modules/@types/three" ] || \
  npm install --prefix "$KIT" --no-save --ignore-scripts --no-audit --no-fund --silent typescript@6.0.2 eslint@10.1.0 @eslint/js@10.0.1 @types/three@0.187.0
HERE="$PWD"
cat > "$KIT/tsconfig.json" <<JSON
{ "extends": "$HERE/tools/tsconfig.json", "compilerOptions": { "paths": { "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js": ["$KIT/node_modules/@types/three/src/Three.d.ts"] } }, "files": ["$HERE/js/start.js", "$HERE/js/main.js", "$HERE/js/solid/app.js", "$HERE/js/solid/sculptor.js", "$HERE/tools/page.d.ts"] }
JSON
# zipangu/ is read only from here, so what TypeScript says about its files is counted but does not fail this check
WENT=0; SAID="$("$KIT/node_modules/.bin/tsc" -p "$KIT/tsconfig.json" --pretty false)" || WENT=$?
[ "$WENT" = 0 ] || grep -q "error TS" <<< "$SAID" || { echo "$SAID"; echo "edomae types: the checker itself failed ($WENT)"; exit 1; }
OURS="$(grep "error TS" <<< "$SAID" | grep -v "zipangu/js/" || true)"
[ -z "$OURS" ] || { echo "$OURS"; echo "edomae types: $(wc -l <<< "$OURS") errors"; exit 1; }
echo "edomae types ok ($(grep -c "zipangu/js/.*error TS" <<< "$SAID" || true) remarks on upstream zipangu/ left alone)"
EDOMAE_LINT="$KIT" "$KIT/node_modules/.bin/eslint" -c tools/eslint.config.mjs --max-warnings 0 js tools
echo "edomae lint ok"
