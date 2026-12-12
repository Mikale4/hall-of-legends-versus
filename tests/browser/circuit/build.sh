#!/bin/bash
# Assemble Halcyon's scenario suite from its parts.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../out"; mkdir -p "$OUT"
PARTS="head scen ${DBG:-} moves charge still air form combo valid ai"
for p in $PARTS tail; do cat "$D/$p.js"; done > "$OUT/circuit.all.js"
echo "$OUT/circuit.all.js"
