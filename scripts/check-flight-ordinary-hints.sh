#!/bin/sh
# LLP 0142: main, alt and zero profiles of FlightOrdinaryHints and of its
# loop-level refinement FlightOrdinaryHintsFlush under FairSpec, free
# profiles, reachability witnesses and premise controls. Regressions at
# fixed sizes, not the proof.
# Usage: check-flight-ordinary-hints.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightOrdinaryHints.tla" "$reports/"
cp "$dir/FlightOrdinaryHints.cfg" "$reports/main.cfg"
cp "$dir/FlightOrdinaryHints.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightOrdinaryHints.zero.cfg" "$reports/zero.cfg"
cd "$reports"

# Each witness is violated when the named situation is reachable.
cat >Witness.tla <<'TLA'
------------------------------ MODULE Witness ------------------------------
EXTENDS FlightOrdinaryHints
NoDedupe == ~(pc > NCalls /\ Len(hpush) < NCalls)
NoLatePipe == ~(~piped /\ pc > NCalls /\ reg = NReg)
NoResume == ~(piped /\ ~dest /\ ~closed)
NoClose == ~closed
NoHintResidue == ~(piped /\ ~dest /\ hq # <<>> /\ wire # <<>>)
NoRegularBeforeHint == ~(\E k \in 1 .. Len(wire) :
  wire[k][1] = "R" /\ \E m \in (k + 1) .. Len(wire) : wire[m][1] = "H")
=============================================================================
TLA

run() { # label module expected
  label=$1 module=$2 expected=$3 status=0
  engine_tlc 4 "" "$label.cfg" "$module.tla" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    Refines) # an action property is reported by its location
      test "$status" != 0
      grep -Eq '^Error: Action property line .* of module FlightOrdinaryHints is violated' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

with() { # label base spec constant-edit checks...
  label=$1 base=$2 spec=$3 edit=$4
  shift 4
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e '/^PROPERTIES/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

run main FlightOrdinaryHints pass
run alt FlightOrdinaryHints pass
run zero FlightOrdinaryHints pass

# Free host results and no byte bound: every rule except HintsFirst holds.
with free main FairSpec 's/^  Short = .*/  Short = FALSE/' \
  'INVARIANT RegisteredCert NoIdUse NoSlotWrite DispatchFifo RegularFifo CloseAfterHints EofComplete' \
  'PROPERTIES Completes'
run free FlightOrdinaryHints pass

# Witnesses: each situation that the properties cover is reachable.
for w in NoDedupe NoLatePipe NoResume NoClose; do
  with "witness-$w" main FairSpec s/^// "INVARIANT $w"
  run "witness-$w" Witness "$w"
done
for w in NoHintResidue NoRegularBeforeHint; do
  with "witness-$w" free FairSpec s/^// "INVARIANT $w"
  run "witness-$w" Witness "$w"
done

# Premise controls. Without the byte bound or an accepting writable a
# regular row can precede a hint (LLP 0135 B5).
with nobound free FairSpec s/^// 'INVARIANT HintsFirst'
run nobound FlightOrdinaryHints HintsFirst
# A hint string that begins with "$" can write a response chunk.
with dollar main FairSpec 's/^  Dollar = .*/  Dollar = TRUE/' 'INVARIANT NoSlotWrite'
run dollar FlightOrdinaryHints NoSlotWrite
# A call after the last task registers its key but queues no row.
with late main FairSpec 's/^  Late = .*/  Late = TRUE/' 'INVARIANT EofComplete'
run late FlightOrdinaryHints EofComplete
# With no fairness the request can stall before close.
with noservice main Spec s/^// 'PROPERTY Completes'
run noservice FlightOrdinaryHints Completes

# LLP 0142 B10: the loop-level refinement. Each profile also checks Refines.
cp "$dir/FlightOrdinaryHintsFlush.tla" "$reports/"
cp "$dir/FlightOrdinaryHintsFlush.cfg" "$reports/flush-main.cfg"
cp "$dir/FlightOrdinaryHintsFlush.alt.cfg" "$reports/flush-alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightOrdinaryHintsFlush.zero.cfg" "$reports/flush-zero.cfg"
cat >FlushWitness.tla <<'TLA'
--------------------------- MODULE FlushWitness ---------------------------
EXTENDS FlightOrdinaryHintsFlush
NeverHintStop == ~hstop
NoRegularStop == ~(fl = "end" /\ ~cap /\ ~hstop)
NoStagedTail == ~(fl = "end" /\ st > 0)
NoFlushClose == ~closed
NoRegularBeforeHint == ~(\E k \in 1 .. Len(wire) :
  wire[k][1] = "R" /\ \E m \in (k + 1) .. Len(wire) : wire[m][1] = "H")
AbsHintsFirst == A!HintsFirst
=============================================================================
TLA

run flush-main FlightOrdinaryHintsFlush pass
run flush-alt FlightOrdinaryHintsFlush pass
run flush-zero FlightOrdinaryHintsFlush pass

# Hint rows of 5, 4 and 2 bytes: the second overflows the view, so the
# byte bound fails and every rule still holds.
with flush-free flush-main FairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' \
  'INVARIANT RenderAtomic NoHintStop StagedBytes CutShape SafeClose HintsFirst' \
  'PROPERTIES Refines Completes'
run flush-free FlightOrdinaryHintsFlush pass

for w in NoRegularStop NoStagedTail NoFlushClose; do
  with "flush-witness-$w" flush-main FairSpec s/^// "INVARIANT $w"
  run "flush-witness-$w" FlushWitness "$w"
done
for w in NeverHintStop NoRegularBeforeHint; do
  with "flush-witness-$w" flush-free FairSpec s/^// "INVARIANT $w"
  run "flush-witness-$w" FlushWitness "$w"
done

# Premise controls. One byte over the bound: the last hint fills the view
# and can take the first false.
with flush-tight flush-main FairSpec 's/^  HBytes = .*/  HBytes = {102, 204, 305, 402}/' 'INVARIANT NeverHintStop'
run flush-tight FlushWitness NeverHintStop
# A staged import prefix moves the view fill into the hint loop.
with flush-prefix flush-main FairSpec 's/^  Prefix = .*/  Prefix = 1/' 'INVARIANT NoHintStop'
run flush-prefix FlightOrdinaryHintsFlush NoHintStop
# A stop on the last hint has the abstract cut of a regular stop, so the
# refinement control uses a prefix that stops on an earlier hint.
with flush-prefix-refines flush-main FairSpec 's/^  Prefix = .*/  Prefix = 3/' 'PROPERTY Refines'
run flush-prefix-refines FlightOrdinaryHintsFlush Refines
# A direct first hint row writes at once, so a regular row can precede a hint.
with flush-direct flush-main FairSpec 's/^  HDirect = .*/  HDirect = {1}/' 'INVARIANT AbsHintsFirst'
run flush-direct FlushWitness AbsHintsFirst
# With no fairness the request can stall before close.
with flush-noservice flush-main Spec s/^// 'PROPERTY Completes'
run flush-noservice FlightOrdinaryHintsFlush Completes
