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
model=$root/tree/l4/flight-wire/FlightWarningReplay
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  flight_expect_profile "$1" "$1.cfg" FlightWarningReplay "$2" "^Error: Invariant $2 is violated" exit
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
