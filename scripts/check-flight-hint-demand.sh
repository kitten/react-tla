#!/bin/sh
# Q69 finite hint/text slice and demand profiles. Usage: $0 <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
out=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
. "$root/scripts/model-engine.sh"
engine_everystate
dir=$root/tree/l4/flight-wire
cp "$dir"/FlightHintDemand.tla "$dir"/FlightHintResplit.tla \
  "$dir"/FlightIteratorHintsFlush.tla "$dir"/FlightOrdinaryHints.tla "$out/"
cp "$dir/FlightHintDemand.cfg" "$out/safety.cfg"
cp "$dir/FlightHintDemand.alt.cfg" "$out/live.cfg"
cd "$out"

run() {
  label=$1 module=$2 expected=$3 workers=$4 status=0
  "$engine_bin" -workers "$workers" -coverage 1 -config "$label.cfg" \
    "$module.tla" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass) test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *) test "$status" != 0
      grep -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s\n' "$label" "$expected"
}

sed -e 's/DSpec/Spec/' -e '/^  Want =/d' -e '/^  Fault =/d' \
  -e 's/INVARIANTS .*/INVARIANTS ResplitPartition ResplitSameLog ResplitMinimal RowsOnce/' \
  safety.cfg >frames.cfg
run frames FlightHintResplit pass auto
run safety FlightHintDemand pass auto
run live FlightHintDemand pass 4

for witness in NoEarlyTerminal NoLateTerminal NoEarlySurplus NoPostEOFDemand; do
  sed "s/INVARIANTS .*/INVARIANT $witness/" safety.cfg >"$witness.cfg"
  run "$witness" FlightHintDemand "$witness" auto
done

for fault in naive 'early done' 'surplus yields'; do
  case $fault in
    naive) label=naive expected=FrameAgreement ;;
    'early done') label=early-done expected=OrdinalResults ;;
    'surplus yields') label=surplus-yields expected=OrdinalResults ;;
  esac
  sed -e "s/Fault = .*/Fault = \"$fault\"/" \
    -e "s/INVARIANTS .*/INVARIANT $expected/" safety.cfg >"$label.cfg"
  run "$label" FlightHintDemand "$expected" auto
done
sed 's/DFair/DTransport/' live.cfg >no-service.cfg
run no-service FlightHintDemand OwedProgram 4

# A fresh hint and a repeated call. With Gap=1 the second call is in the
# generator; with Gap=2 both calls are. Same one-yield word as the slice check.
for gap in 0 1 2; do
  cat >"transport-$gap.cfg" <<CFG
SPECIFICATION FairSpec
CONSTANTS
  NCalls = 2
  Repeats = {2}
  NReg = 4
  NRoot = 2
  RPair = {3}
  Accepting = FALSE
  View = 8
  HBytes = {101, 201}
  HDirect = {1}
  PBytes = {302}
  RBytes = {102, 202, 300, 402}
  RDirect = {}
  Prefix = 0
  Gap = $gap
INVARIANTS RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst
PROPERTIES Refines Completes
CHECK_DEADLOCK FALSE
CFG
  run "transport-$gap" FlightIteratorHintsFlush pass auto
done
mkdir split-pair
cp FlightOrdinaryHints.tla split-pair/
sed 's/^Width == .*/Width == 1/' FlightIteratorHintsFlush.tla >split-pair/FlightIteratorHintsFlush.tla
sed -e '/^PROPERTIES/d' -e 's/INVARIANTS .*/INVARIANT PairAtomic/' \
  transport-1.cfg >split-pair/split-pair.cfg
(cd split-pair && run split-pair FlightIteratorHintsFlush PairAtomic auto)
