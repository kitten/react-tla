#!/bin/sh
# Abstract accounting only. Does not load React or a transport harness.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
root=$flight_root
model=$root/tree/l4/flight-wire/FlightDevelopmentResources
cp "$model.tla" "$2/"
cp "$model.cfg" "$2/main.cfg"
cp "$model.alt.cfg" "$2/alt.cfg"
cd "$2"
engine_sha256 > tlc.sha256

run() {
  label=$1 expected=$2 status=0
  engine_tlc 1 "$label.states" "$label.cfg" FlightDevelopmentResources >"$label.log" 2>&1 || status=$?
  echo "$status" >"$label.exit"
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
    rg -q '0 states left on queue' "$label.log"
  else
    test "$status" != 0
    rg -q "Invariant $expected is violated" "$label.log"
  fi
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
}

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" \
    -e "s/^INVARIANTS .*/INVARIANT $3/" main.cfg >"$1.cfg"
  run "$1" "$3"
}

run main pass
run alt pass
mutant ledger 'skip ledger' ReservationAccounting
mutant cross-channel 'global successor' SuccessorAccounting
mutant pooled 'pooled length' LengthAccounting
