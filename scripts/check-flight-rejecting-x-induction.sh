#!/bin/sh
# LLP 0139: main and alt profiles of FlightRejectingXInduction. Regressions
# of the stated strengthening at two sizes, not the proof and not a Q60 bound.
# Usage: check-flight-rejecting-x-induction.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$dir/FlightRejectingXFlush.tla" "$dir/FlightRejectingXInduction.tla" "$reports/"
cp "$dir/FlightRejectingXInduction.cfg" "$reports/main.cfg"
cp "$dir/FlightRejectingXInduction.alt.cfg" "$reports/alt.cfg"
cd "$reports"

for label in main alt; do
  status=0
  node "$cli" -workers 4 -config "$label.cfg" FlightRejectingXInduction.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  test "$status" = 0
  grep -q 'Model checking completed. No error has been found' "$label.log"
  printf '%s: pass ' "$label"
  grep -E 'distinct states found' "$label.log" | tr '\n' ' '
  printf '\n'
done
