#!/bin/sh
# Abstract render only. Does not load React or a transport harness.
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightQuiescentRender
cp "$model.tla" "$2/"
cp "$model.cfg" "$2/main.cfg"
cp "$model.alt.cfg" "$2/alt.cfg"
cp "$root/scripts/FlightQuiescentRender.zero.cfg" "$2/zero.cfg"
cd "$2"
shasum -a 256 "$jar" | cut -d ' ' -f 1 > tlc.sha256

run() {
  label=$1 expected=$2 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" \
    -config "$label.cfg" FlightQuiescentRender >"$label.log" 2>&1 || status=$?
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
(cd unfair && cp ../main.cfg unfair.cfg && run unfair 'Temporal properties were violated')
