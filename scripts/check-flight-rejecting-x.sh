#!/bin/sh
# Abstract slot service only. No React, transport or boundary probe.
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightRejectingX
cp "$model.tla" "$2/"
cp "$model.cfg" "$2/main.cfg"
cp "$model.alt.cfg" "$2/alt.cfg"
cp "$root/scripts/FlightRejectingX.zero.cfg" "$2/zero.cfg"
cd "$2"
shasum -a 256 "$jar" | cut -d ' ' -f 1 > tlc.sha256

run() {
  label=$1 expected=$2 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" \
    -config "$label.cfg" FlightRejectingX >"$label.log" 2>&1 || status=$?
  echo "$status" >"$label.exit"
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
    rg -q '0 states left on queue' "$label.log"
  else
    test "$status" = 12
    rg -q "Invariant $expected is violated" "$label.log"
  fi
  rg '(^Error:|states generated|No error has been found)' "$label.log"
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
