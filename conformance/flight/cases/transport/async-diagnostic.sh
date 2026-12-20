#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightAsyncDiagnostic
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$1.cfg" FlightAsyncDiagnostic "$2" "^Error: Invariant $2 is violated" exit
  flight_print_profile "$1"
}

control() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" alt.cfg >"$1.cfg"
  run "$1" "$3"
}

run main pass
run alt pass
run zero pass
control skip-charge 'skip charge' Reservation
control lost-successor 'lost successor' SameEndpointSuffix
control early-descriptor 'early descriptor' DescriptorReady
control await-result 'await result' OrdinaryObservation
control await-timer 'await timer' OrdinaryObservation
control muted-log 'muted log' Effects
control witness none NoPendingResultWitness
