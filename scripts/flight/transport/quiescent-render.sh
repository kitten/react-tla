#!/bin/sh
# Abstract render only. Does not load React or a transport harness.
set -eu
flight_helpers=$(dirname -- "$0")/../shared
. "$flight_helpers/worker.sh"
. "$flight_root/scripts/flight/shared/model-check.sh"
flight_jar_directory "$@"
model=$root/tree/l4/flight-wire/FlightQuiescentRender
flight_stage_profiles "$model" "$engine_out"
cd "$engine_out"
engine_sha256 > tlc.sha256

run() {
  engine_profile "$1" "$1.cfg" FlightQuiescentRender "$2" "$2" drained
  flight_print_profile "$1" ^Error:
}

mutant() {
  sed "s/Fault = \"none\"/Fault = \"$3\"/" "$2.cfg" >"$1.cfg"
  run "$1" "$4"
}

run main pass
run alt pass
run zero pass

# Isolate the relational check and require witnesses with both trees committed.
for fault in history identity diagnostic; do
  sed -e "s/Fault = \"none\"/Fault = \"$fault\"/" \
    -e 's/^INVARIANTS .*/INVARIANTS Observations SameTree/' main.cfg >"$fault.cfg"
  run "$fault" 'Invariant SameTree is violated'
done
mutant fixed-arity alt 'fixed arity' 'Invariant FinalTree is violated'

mkdir unfair
sed 's/ \/\\ \\A i \\in Sides: WF_vars(Render(i))//' FlightQuiescentRender.tla >unfair/FlightQuiescentRender.tla
(cd unfair && cp ../main.cfg unfair.cfg && run unfair 'Temporal propert(ies were|y OwedRender was) violated')
