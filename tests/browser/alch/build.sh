#!/bin/bash
# Assemble Cinnabar's scenario suite from its parts.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head scen ${DBG:-} ${MORE:-}"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/alch.all.js"
echo "$OUT/alch.all.js"
