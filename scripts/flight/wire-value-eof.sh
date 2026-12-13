#!/bin/sh
# Standalone TLC runs. No other Flight harness or model is loaded.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightWireValueEOF
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightWireValueEOF.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 cfg=$2 expected=$3 status=0
  engine_tlc 1 "$label.states" "$cfg" FlightWireValueEOF >"$label.log" 2>&1 || status=$?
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
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" \
    -e '/^PROPERTY /d' "${4:-main}.cfg" >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

mutant partial-publication prefix Framing
mutant early-eof early-end SuccessfulEnd
mutant forget-on-eof forget Framing
mutant missed-empty empty Framing zero
mutant late-empty late-empty Framing zero
mutant early-ready early-ready SuccessfulEnd zero
