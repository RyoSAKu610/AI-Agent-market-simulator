#!/usr/bin/env bash
# Every check an edomae/ change must pass. The repository's scripts/check.sh (CI) runs this.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "› 江戸前 Edomae: pure logic (ring layout, 万世時計 day, planted feet, looks, headlines, money, companions)"
node tools/edomae.test.mjs

echo "› edges, races, safety and upkeep (what went wrong once)"
node tools/quality.test.mjs

echo "› Edomae module syntax"
for f in js/*.js js/lib/*.js js/solid/*.js js/solid/places/*.js; do
  # ES modules (import/export, top-level await), so check them as modules
  node --input-type=module --check < "$f"
done
for f in tools/*.mjs; do node --check "$f"; done

echo "› types and lint"
if [ -d "${EDOMAE_LINT:-${TMPDIR:-/tmp}/edomae-lint-1}/node_modules/typescript" ]; then bash tools/lint.sh; else echo "not run here: bash edomae/tools/lint.sh fetches the two tools (outside the repository) and runs them"; fi

echo "› upstream it reads (zipangu/, read-only) is where Edomae expects it"
for f in ../zipangu/js/data.js ../zipangu/js/sim.js ../zipangu/world/districts.json; do [ -e "$f" ] || { echo "missing $f"; exit 1; }; done

echo "All edomae checks passed."
