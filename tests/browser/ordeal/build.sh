#!/bin/bash
# Assemble Ordeal's scenario suite from its parts.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head scen moves spec rules combo"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/ordeal.all.js"
echo "$OUT/ordeal.all.js"
