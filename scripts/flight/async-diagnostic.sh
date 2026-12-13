#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightAsyncDiagnostic
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightAsyncDiagnostic.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 1 "$label.states" "$label.cfg" FlightAsyncDiagnostic >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "^Error: Invariant $expected is violated" "$label.log"
  fi
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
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
