#!/bin/sh
# Abstract render only. Does not load React or a transport harness.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
root=$flight_root
model=$root/tree/l4/flight-wire/FlightQuiescentRender
cp "$model.tla" "$2/"
cp "$model.cfg" "$2/main.cfg"
cp "$model.alt.cfg" "$2/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightQuiescentRender.zero.cfg" "$2/zero.cfg"
cd "$2"
engine_sha256 > tlc.sha256

run() {
  label=$1 expected=$2 status=0
  engine_tlc 1 "$label.states" "$label.cfg" FlightQuiescentRender >"$label.log" 2>&1 || status=$?
  echo "$status" >"$label.exit"
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
    rg -q '0 states left on queue' "$label.log"
  else
    test "$status" != 0
    rg -q "$expected" "$label.log"
  fi
  rg '(^Error:|states generated|No error has been found)' "$label.log"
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
