#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightAsyncDiagnostic
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  flight_expect_profile "$1" "$1.cfg" FlightAsyncDiagnostic "$2" "^Error: Invariant $2 is violated" exit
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
