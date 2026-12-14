#!/bin/sh
# Standalone TLC runs. No other Flight harness or model is loaded.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightWireCollections
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  flight_expect_profile "$1" "$2" FlightWireCollections "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" \
    -e '/^PROPERTY /d' main.cfg >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

mutant snapshot-before-input early ReadyInputs
mutant split-path-alias split CollectionRoundTrip
mutant merge-equal-arrays merge CollectionRoundTrip
mutant reverse-member-order reverse CollectionRoundTrip
