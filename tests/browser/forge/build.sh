#!/bin/bash
# Assemble Crucible's scenario suite from its parts.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head scen ${DBG:-} moves ${MORE:-}"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/forge.all.js"
echo "$OUT/forge.all.js"
