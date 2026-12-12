#!/bin/bash
# Assemble Caprice's scenario suite from its parts.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head scen moves aim spec rules combo"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/heretic.all.js"
echo "$OUT/heretic.all.js"
