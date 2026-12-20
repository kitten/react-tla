#!/bin/sh
# Standalone everystate runs. No other Flight harness or model is loaded.
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightWireValueEOF
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$2" FlightWireValueEOF "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() { flight_mutant "$1" "$2" "$3" "${4:-main}"; }

mutant partial-publication prefix Framing
mutant early-eof early-end SuccessfulEnd
mutant forget-on-eof forget Framing
mutant missed-empty empty Framing zero
mutant late-empty late-empty Framing zero
mutant early-ready early-ready SuccessfulEnd zero
