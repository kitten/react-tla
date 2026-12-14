#!/bin/sh
# Abstract accounting only. Does not load React or a transport harness.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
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
  flight_expect_profile "$1" "$1.cfg" FlightDevelopmentResources "$2" "Invariant $2 is violated" drained
  flight_print_profile "$1"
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
