#!/bin/sh
# Abstract accounting only. Does not load React or a transport harness.
set -eu
flight_helpers=$(dirname -- "$0")/../shared
. "$flight_helpers/worker.sh"
. "$flight_root/scripts/flight/shared/model-check.sh"
flight_jar_directory "$@"
model=$root/tree/l4/flight-wire/FlightDevelopmentResources
cp "$model.tla" "$engine_out/"
cp "$model.cfg" "$engine_out/main.cfg"
cp "$model.alt.cfg" "$engine_out/alt.cfg"
cd "$engine_out"
engine_sha256 > tlc.sha256

run() {
  engine_profile "$1" "$1.cfg" FlightDevelopmentResources "$2" "Invariant $2 is violated" drained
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
