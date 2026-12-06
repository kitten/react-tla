#!/bin/sh
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightWarningReplay
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightWarningReplay.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" -config "$label.cfg" FlightWarningReplay >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "^Error: Invariant $expected is violated" "$label.log"
  fi
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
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
