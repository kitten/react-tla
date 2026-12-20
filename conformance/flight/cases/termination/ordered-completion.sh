#!/bin/sh
# Standalone everystate runs. No other Flight harness or model is loaded.
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightOrderedCompletion
flight_stage_profiles "$model" "$reports" "$(dirname "$model")/FlightRowReady.tla"
cd "$reports"

run() {
  engine_profile "$1" "$2" FlightOrderedCompletion "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() { flight_mutant "$1" "$2" "$3" "${4:-main}"; }

mutant early-empty empty Framed zero
mutant late-definition placement ProducerOrder

mutant ignored-writer debt Writers
mutant stream-bypass bypass StreamPrefix
mutant wrong-ordinal slot Slots
