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
model=$root/tree/l4/flight-wire/FlightWireConstructors
cp "$model.tla" "$reports/"
cp "$root/tree/l4/flight-wire/FlightConstructorValues.tla" "$reports/"

cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightWireConstructors.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 cfg=$2 expected=$3 status=0
  engine_tlc 1 "$label.states" "$cfg" FlightWireConstructors >"$label.log" 2>&1 || status=$?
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
    -e '/^PROPERTY /d' main.cfg >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

mutant dropped-byte byte BytePrefix
mutant reordered-duplicates order ConstructorContent
mutant wrong-file-type type ConstructorContent
mutant string-instead-of-file kind ConstructorContent
