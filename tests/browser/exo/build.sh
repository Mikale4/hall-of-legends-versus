#!/bin/bash
# Assemble Exodus's scenario suite from its parts.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head scen ${DBG:-} moves ${MORE:-}"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/exo.all.js"
echo "$OUT/exo.all.js"
