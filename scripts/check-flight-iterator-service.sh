#!/bin/sh
# Abstract service only. Does not load React or a transport harness.
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightIteratorService
cp "$model.tla" "$2/"
cp "$model.cfg" "$2/main.cfg"
cp "$model.alt.cfg" "$2/alt.cfg"
cp "$root/scripts/FlightIteratorService.zero.cfg" "$2/zero.cfg"
cd "$2"
shasum -a 256 "$jar" | cut -d ' ' -f 1 > tlc.sha256

run() {
  label=$1 expected=$2 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" \
    -config "$label.cfg" FlightIteratorService >"$label.log" 2>&1 || status=$?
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
mutant receipt-grant main 'receipt grant' 'Invariant Grants is violated'
mutant extra-steals-return main 'extra steals return' 'Invariant Settlements is violated'
mutant skip-hole main 'skip hole' 'Invariant ObservedPrefix is violated'
mutant fixed-return alt 'fixed return' 'Invariant Settlements is violated'

# Check EOF independently of grant safety, so the control reaches the step check.
sed -e 's/Fault = "none"/Fault = "end grants"/' \
  -e '/^INVARIANTS /d' -e 's/^PROPERTIES .*/PROPERTY EndIsSilent/' main.cfg >end-grants.cfg
run end-grants 'Action property EndIsSilent is violated'

# Remove only the service premise, keeping delivery and demand conditional.
mkdir unfair
sed 's/ \/\\ WF_vars(Service)//' FlightIteratorService.tla >unfair/FlightIteratorService.tla
sed 's/^PROPERTIES .*/PROPERTY OwedService/' main.cfg >unfair/unfair.cfg
(cd unfair && run unfair 'Temporal property OwedService was violated')
