#!/bin/sh
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
mkdir "$2"
model=$root/tree/l4/ordered-sequence
cp "$model"/OrderedSequence.tla "$model"/OrderedSequenceView.tla "$model"/OrderedSequence*.cfg "$2/"
cp "$root/scripts/OrderedSequence.zero.cfg" "$2/"

cd "$2"

run() {
  label=$1 cfg=$2 expected=$3 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" -config "$cfg" OrderedSequence >"$label.log" 2>&1 || status=$?
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "$expected" "$label.log"
  fi
  rg '(^Error:|states generated|No error has been found)' "$label.log"
}

run main OrderedSequence.cfg pass
run alt OrderedSequence.alt.cfg pass
run zero OrderedSequence.zero.cfg pass

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$1\"/" -e "s/^INVARIANTS .*/INVARIANT $2/" \
    -e '/^PROPERTY /d' OrderedSequence.cfg >"$1.cfg"
  run "$1" "$1.cfg" "Invariant $2 is violated"
}

mutant swap OrdinalPrefix
mutant unready ItemReadiness
mutant early TerminalAfterItems
mutant unstable CompletedAgreement
sed 's/Fault = "none"/Fault = "stall"/' OrderedSequence.cfg >stall.cfg
run stall stall.cfg 'Temporal properties were violated'
