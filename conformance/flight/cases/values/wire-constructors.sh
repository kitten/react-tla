#!/bin/sh
# Standalone everystate runs. No other Flight harness or model is loaded.
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightWireConstructors
cp "$model.tla" "$reports/"
cp "$root/tree/l4/flight-wire/FlightConstructorValues.tla" "$reports/"

flight_stage_configs "$model" "$reports" "$root/tree/l4/flight-wire/manual-configs/FlightWireConstructors.zero.cfg"
cd "$reports"

run() {
  engine_profile "$1" "$2" FlightWireConstructors "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() { flight_mutant "$1" "$2" "$3" main; }

mutant dropped-byte byte BytePrefix
mutant reordered-duplicates order ConstructorContent
mutant wrong-file-type type ConstructorContent
mutant string-instead-of-file kind ConstructorContent
