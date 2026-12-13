#!/bin/sh
# Usage: $0 <new report directory>
set -eu
. "$(dirname -- "$0")/worker.sh"
test "$#" = 1
. "$(dirname -- "$0")/../model-engine.sh"
engine_everystate
mkdir "$1"
dir=$engine_root/tree/l4/flight-wire
cp "$dir"/FlightSingleShot.tla "$dir"/FlightLengthFrame.tla "$dir"/FlightEmptyItemCore.tla "$1/"
cp "$dir"/FlightIteratorHintsFlush.tla "$dir"/FlightOrdinaryHints.tla "$1/"
cp "$dir"/FlightSingleShot.cfg "$1/mixed.cfg"
cp "$dir"/FlightSingleShot.alt.cfg "$1/mixed-live.cfg"
cd "$1"
engine_sha256 > checker.sha256

run() {
  label=$1 expected=$2 workers=$3 status=0
  "$engine_bin" -workers "$workers" -coverage 1 -config "$label.cfg" "${4:-FlightSingleShot}" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      rg -q 'Model checking completed. No error has been found' "$label.log"
      rg -q '0 states left on queue' "$label.log" ;;
    *)
      test "$status" != 0
      rg -q "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s\n' "$label" "$expected"
}

sed 's/"mixed"/"zero"/' mixed.cfg >zero.cfg
sed 's/"mixed"/"zero"/' mixed-live.cfg >zero-live.cfg
for profile in zero mixed; do
  run "$profile" pass auto
  run "$profile-live" pass 4
done

for witness in NoEarlyTerminal NoEarlyExtras NoLateTerminal NoPostEOF NoFastPath; do
  sed -e '/^PROPERTY/d' -e "s/INVARIANTS .*/INVARIANT $witness/" mixed.cfg >"$witness.cfg"
  run "$witness" "$witness" auto
done

mutant() {
  sed -e "s/Fault = .*/Fault = \"$2\"/" -e '/^PROPERTY/d' \
    -e "s/INVARIANTS .*/INVARIANT $3/" mixed.cfg >"$1.cfg"
  run "$1" "$3" auto
}
mutant comma 'comma dispatch' FramePrefix
mutant early-terminal 'early terminal' OrdinalResults
mutant reserved-extra 'reserved extra repeats' OrdinalResults
mutant fast-extra 'surplus repeats' OrdinalResults
sed 's/SPECIFICATION Fair/SPECIFICATION Transport/' mixed-live.cfg >unowed.cfg
run unowed OwedProgram 4

# Reuse the FIFO flush model with no hint calls. View 64 and the actual
# 4096-byte view take identical branches for either (<64 byte) word.
for profile in zero mixed; do
  case $profile in
    zero) nreg=3 pair='{}' header='{}' bodies='{104,220,304}' ;;
    mixed) nreg=6 pair='{4,5}' header='{405,505}' bodies='{104,220,306,400,502,604}' ;;
  esac
  cat >"flush-$profile.cfg" <<CFG
SPECIFICATION Spec
CONSTANTS
  NCalls = 0
  Repeats = {}
  NReg = $nreg
  NRoot = 2
  RPair = $pair
  Accepting = TRUE
  View = 64
  HBytes = {}
  HDirect = {}
  PBytes = $header
  RBytes = $bodies
  RDirect = {}
  Prefix = 0
  Gap = 0
INVARIANTS RenderAtomic StagedBytes PairAtomic Erasure RegularFifo SafeClose
PROPERTY Refines
CHECK_DEADLOCK FALSE
CFG
  sed -e 's/SPECIFICATION Spec/SPECIFICATION FairSpec/' -e '/^INVARIANTS/d' \
    -e 's/PROPERTY Refines/PROPERTY Completes/' "flush-$profile.cfg" >"flush-$profile-live.cfg"
  run "flush-$profile" pass auto FlightIteratorHintsFlush
  run "flush-$profile-live" pass 4 FlightIteratorHintsFlush
done
mkdir split-pair
cp FlightOrdinaryHints.tla split-pair/
sed 's/^Width == .*/Width == 1/' FlightIteratorHintsFlush.tla >split-pair/FlightIteratorHintsFlush.tla
sed -e '/^PROPERTY/d' -e 's/INVARIANTS .*/INVARIANT PairAtomic/' \
  flush-mixed.cfg >split-pair/split-pair.cfg
(cd split-pair && run split-pair PairAtomic auto FlightIteratorHintsFlush)
