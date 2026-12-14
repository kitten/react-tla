#!/bin/sh
# Standalone Everystate runs, including the zero-cap profile.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
mkdir "$engine_out"
reports=$(cd "$engine_out" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightStreamSuccessor
flight_stage_profiles "$model" "$reports" "$(dirname "$model")/FlightRowReady.tla"
cd "$reports"

run() {
  flight_expect_profile "$1" "$2" FlightStreamSuccessor.tla "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" \
    -e '/^PROPERTY /d' "${4:-main}.cfg" >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

mutant early-dispatch early-frame Framed
mutant unpaid-writer ignore-writer Writers
mutant incorrectly-retained-tail retain-tail Cut
mutant detached-listener-loss lose-listeners Cut
