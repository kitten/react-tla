#!/bin/sh
# Abstract render only. Does not load React or a transport harness.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
root=$flight_root
model=$root/tree/l4/flight-wire/FlightQuiescentRender
flight_stage_profiles "$model" "$2"
cd "$2"
engine_sha256 > tlc.sha256

run() {
  flight_expect_profile "$1" "$1.cfg" FlightQuiescentRender "$2" "$2" drained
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
