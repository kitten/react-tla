#!/bin/sh
# Standalone everystate runs. No other Flight harness or model is loaded.
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightWireCollections
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$2" FlightWireCollections "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() { flight_mutant "$1" "$2" "$3" main; }

mutant snapshot-before-input early ReadyInputs
mutant split-path-alias split CollectionRoundTrip
mutant merge-equal-arrays merge CollectionRoundTrip
mutant reverse-member-order reverse CollectionRoundTrip
