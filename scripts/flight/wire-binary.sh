#!/bin/sh
# Standalone TLC runs. No other Flight harness or model is loaded.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
flight_jar_reports "$@"
model=$root/tree/l4/flight-wire/FlightWireBinary
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  flight_expect_profile "$1" "$2" FlightWireBinary "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() { flight_mutant "$1" "$2" "$3" main; }

mutant wrong-window window PayloadPrefix
mutant dropped-slice-byte drop PayloadPrefix
mutant wrong-kind tag BinaryRoundTrip
mutant split-path-alias split BinaryRoundTrip
mutant merge-equal-binary-objects merge BinaryRoundTrip
