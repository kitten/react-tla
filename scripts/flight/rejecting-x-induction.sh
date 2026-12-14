#!/bin/sh
# LLP 0139: main and alt profiles of FlightRejectingXInduction. Regressions
# of the stated strengthening at two sizes, not the proof and not a Q60 bound.
# Usage: pnpm flight rejecting-x-induction -- <new report dir>
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
flight_ts_reports "$@"
cp "$dir/FlightRejectingXFlush.tla" "$dir/FlightRejectingXInduction.tla" "$reports/"
cp "$dir/FlightRejectingXInduction.cfg" "$reports/main.cfg"
cp "$dir/FlightRejectingXInduction.alt.cfg" "$reports/alt.cfg"
cd "$reports"

for label in main alt; do
  flight_four "$label" FlightRejectingXInduction pass
  flight_summary 'distinct states found'
done
