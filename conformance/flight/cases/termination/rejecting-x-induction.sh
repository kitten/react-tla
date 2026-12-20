#!/bin/sh
# LLP 0139: main and alt profiles of FlightRejectingXInduction. Regressions
# of the stated strengthening at two sizes, not the proof and not a justified bound.
# Usage: pnpm flight rejecting-x-induction -- <new report dir>
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
cp "$dir/FlightRejectingXFlush.tla" "$dir/FlightRejectingXInduction.tla" "$reports/"
cp "$dir/FlightRejectingXInduction.cfg" "$reports/main.cfg"
cp "$dir/FlightRejectingXInduction.alt.cfg" "$reports/alt.cfg"
cd "$reports"

for label in main alt; do
  flight_four "$label" FlightRejectingXInduction pass
  flight_summary 'distinct states found'
done
