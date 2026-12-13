#!/bin/sh
set -eu
. "$(dirname -- "$0")/model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
mkdir "$2"
model=$root/tree/l4/ordered-sequence
cp "$model"/OrderedSequence*.tla "$model"/OrderedSequence*.cfg "$2/"
cp "$root"/tree/l4/ordered-sequence/manual-configs/OrderedSequence*.zero.cfg "$root/tree/l4/flight-wire/FlightRowReady.tla" "$2/"

cd "$2"

module=OrderedSequence
run() {
  label=$1 cfg=$2 expected=$3 status=0
  engine_tlc 1 "$label.states" "$cfg" "$module" >"$label.log" 2>&1 || status=$?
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
mutant wrong CertifiedPrefix
# Both sides deterministically use the same wrong first value. Agreement
# alone must pass when tested without the per-side certificate invariant.
sed 's/^INVARIANT CertifiedPrefix$/INVARIANT CompletedAgreement/' wrong.cfg >wrong-agreement.cfg
run wrong-agreement wrong-agreement.cfg pass
sed 's/Fault = "none"/Fault = "stall"/' OrderedSequence.cfg >stall.cfg
# Older TLC does not name an eventuality in this diagnostic. Ensure the config
# selects exactly this one temporal property and retains the safety checks.
test "$(rg '^PROPERT(Y|IES) ' stall.cfg)" = 'PROPERTY FixtureDrains'
run stall stall.cfg '^Error: Temporal propert(ies were|y FixtureDrains was) violated\.$'

module=OrderedSequenceAdapter
run adapter-main OrderedSequenceAdapter.cfg pass
run adapter-alt OrderedSequenceAdapter.alt.cfg pass
run adapter-zero OrderedSequenceAdapter.zero.cfg pass

sed -e 's/Fault = "none"/Fault = "copy"/' -e 's/^INVARIANTS .*/INVARIANT AdapterGrants/' \
  -e '/^PROPERTY /d' OrderedSequenceAdapter.cfg >adapter-copy.cfg
run adapter-copy adapter-copy.cfg 'Invariant AdapterGrants is violated'
