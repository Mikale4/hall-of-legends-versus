#!/bin/bash
# Assemble Myriad's scenario suite from its parts (add `rt` to include the route-debugging helpers).
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head extra scen extra2 extra3 combo ai"; [ "$1" = rt ] && PARTS="$PARTS rt"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/myr.all.js"
echo "$OUT/myr.all.js"
