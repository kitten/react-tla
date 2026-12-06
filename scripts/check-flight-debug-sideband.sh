#!/bin/sh
# Standalone TLC runs. No other Flight harness or model is loaded.
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightDebugSideband
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightDebugSideband.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 cfg=$2 expected=$3 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" -config "$cfg" FlightDebugSideband >"$label.log" 2>&1 || status=$?
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "Invariant $expected is violated" "$label.log"
  fi
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" main.cfg >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

mutant early-close 'one end' EndpointClose
mutant skip-dependency 'skip dependency' Publication
mutant couple-publication 'couple publication' Independent
mutant require-unwired-side 'require side' Independent
mutant production-listens 'production listens' EndpointClose

mutant skip-diagnostic 'skip diagnostic' Publication
mutant couple-value 'couple value' Independent
mutant replay-muted 'replay muted' Publication

witness() {
  sed -e "s/^INVARIANTS .*/INVARIANT $2/" main.cfg >"$1.cfg"
  run "$1" "$1.cfg" "$2"
}

witness value-first NoValueFirst
witness diagnostic-first NoNoticeFirst
witness muted-completion NoMutedCompletion
