#!/bin/sh
# Standalone Everystate runs, including the zero-cap profile.
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightStreamSuccessor
flight_stage_profiles "$model" "$reports" "$(dirname "$model")/FlightRowReady.tla"
cd "$reports"

run() {
  engine_profile "$1" "$2" FlightStreamSuccessor.tla "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() { flight_mutant "$1" "$2" "$3" "${4:-main}"; }

mutant early-dispatch early-frame Framed
mutant unpaid-writer ignore-writer Writers
mutant incorrectly-retained-tail retain-tail Cut
mutant detached-listener-loss lose-listeners Cut
