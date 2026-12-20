#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightWarningReplay
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$1.cfg" FlightWarningReplay "$2" "^Error: Invariant $2 is violated" exit
  flight_print_profile "$1"
}

run main pass
run alt pass
run zero pass

control() {
  sed "s/Fault = \"none\"/Fault = \"$2\"/" alt.cfg >"$1.cfg"
  sed 's/^INVARIANTS .*/INVARIANT OrdinaryValue/' "$1.cfg" >"$1-value.cfg"
  run "$1-value" pass
  run "$1" InlineReplay
}

control missing-text 'missing text'
control early-warning 'early warning'
