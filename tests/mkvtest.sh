#!/bin/bash
# The test copy: the game with the testbed (and a second testbed) in the roster, in tests/.vtest
# (or $VTEST). Serve it on port 8811 for the browser suites; serve the repo itself on 8810 for checks
# against the real build.
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${VTEST:-$REPO/tests/.vtest}"
rm -rf "$OUT" && mkdir -p "$OUT" && cp -r "$REPO/index.html" "$REPO/js" "$REPO/vendor" "$OUT/"
python3 - "$OUT/js/roster.js" <<'PY'
import sys
p = sys.argv[1]; s = open(p).read()
s = "import { TESTBED } from './testbed.js';\n" + s
assert "export const ROSTER = {\n" in s
s = s.replace("export const ROSTER = {\n", "export const ROSTER = {\n  testbed: TESTBED,\n  testbed2: { ...TESTBED, name: 'Testbed Mk II', title: 'Second test fighter', look: 'shinobi', hue: '#d07a7a', ai: { style: 'rush' }, moves: { ...TESTBED.moves } },\n", 1)
open(p, 'w').write(s)
PY
echo "test copy: $OUT"
