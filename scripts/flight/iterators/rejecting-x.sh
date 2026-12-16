#!/bin/sh
# Abstract slot service only. No React, transport or boundary probe.
set -eu
flight_helpers=$(dirname -- "$0")/../shared
. "$flight_helpers/worker.sh"
. "$flight_root/scripts/flight/shared/model-check.sh"
flight_jar_directory "$@"
model=$root/tree/l4/flight-wire/FlightRejectingX
flight_stage_profiles "$model" "$engine_out"
cd "$engine_out"
engine_sha256 > tlc.sha256

run() {
  engine_profile "$1" "$1.cfg" FlightRejectingX "$2" "Invariant $2 is violated" drained 12
  flight_print_profile "$1" ^Error:
}

run main pass
run alt pass
run zero pass
for witness in early late; do
  sed "s/WitnessKind = \"off\"/WitnessKind = \"$witness\"/" main.cfg >"$witness.cfg"
  run "$witness" ExcludeWitness
done
sed -e 's/LimitB = 2/LimitB = 3/' -e 's/WitnessKind = "off"/WitnessKind = "nested"/' \
  main.cfg >nested.cfg
run nested ExcludeWitness

sed 's/Fault = "none"/Fault = "closed growth"/' zero.cfg >closed-growth.cfg
run closed-growth Storage
sed 's/Fault = "none"/Fault = "split reason"/' main.cfg >split-reason.cfg
run split-reason Observations
