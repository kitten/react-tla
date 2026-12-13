#!/bin/sh
# LLPs 0143 and 0144: main, alt, zero and gap profiles of
# FlightIteratorHintsFlush under FairSpec, a free profile, reachability
# witnesses and premise controls. Each profile also checks Refines against
# FlightOrdinaryHints. Then FlightHintResplit at two more sizes, with a
# witness and a control. Regressions at fixed sizes, not the proof.
# Usage: pnpm flight iterator-hints -- <new report dir>
set -eu
. "$(dirname -- "$0")/worker.sh"
flight_refines_location=1
. "$(dirname -- "$0")/model-check.sh"
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$flight_root
dir=$root/tree/l4/flight-wire
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" "$reports/"
cp "$dir/FlightIteratorHintsFlush.cfg" "$reports/main.cfg"
cp "$dir/FlightIteratorHintsFlush.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightIteratorHintsFlush.zero.cfg" "$reports/zero.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightIteratorHintsFlush.gap.cfg" "$reports/gap.cfg"
cp "$dir/FlightHintResplit.tla" "$reports/"
cp "$dir/FlightHintResplit.cfg" "$reports/resplit.cfg"
cd "$reports"

# Each witness is violated when the named situation is reachable.
cat >Witness.tla <<'TLA'
------------------------------ MODULE Witness ------------------------------
EXTENDS FlightIteratorHintsFlush
NoPairStop == ~(fl = "end" /\ ~cap /\ ~hstop /\ sub[Len(sub)][1] = "C")
NoReplayGap == ~wbdiff
NoStagedTail == ~(fl = "end" /\ st > 0)
NoClose == ~closed
NeverHintStop == ~hstop
NoHintAfterEmptyText == ~(\E j \in 1 .. Len(wire) - 1 :
  wire[j][1] = "C" /\ RB(wire[j][2]) = 0 /\ wire[j + 1][1] = "H")
NoRegularBeforeHint == ~(\E k \in 1 .. Len(wire) :
  wire[k][1] # "H" /\ \E m \in (k + 1) .. Len(wire) : wire[m][1] = "H")
AbsHintsFirst == A!HintsFirst
NoEmptyHeaderCut == ~(fl = "end" /\ sub # <<>> /\ sub[Len(sub)][1] = "C"
  /\ RB(sub[Len(sub)][2]) = 0 /\ hq # <<>>)
NoDoneWithHintQueued == ~(fl = "end" /\ reg = NReg /\ rq = <<>> /\ hq # <<>>)
NoGapCall == ~InGap
NoCrossDedupe == ~(InGap /\ Key(pc) \in seen)
=============================================================================
TLA
cat >ResplitControl.tla <<'TLA'
-------------------------- MODULE ResplitControl ---------------------------
EXTENDS FlightHintResplit
NaiveSameLog == \A k \in 1 .. NSlices : RegOnly(LogR[k]) = LogNaive[k]
NoMove == \A p \in 1 .. N : Target[p] = si[p]
=============================================================================
TLA

with() { # label base spec constant-edit checks...
  label=$1 base=$2 spec=$3 edit=$4
  shift 4
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e '/^PROPERTIES/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

check_flight_model main FlightIteratorHintsFlush pass
check_flight_model alt FlightIteratorHintsFlush pass
check_flight_model zero FlightIteratorHintsFlush pass
# LLP 0144: calls 3 and 4 run in the generator before it suspends, and
# call 3 repeats the key of call 1 from field h.
check_flight_model gap FlightIteratorHintsFlush pass

# Hint rows of 5, 4 and 2 bytes: the second overflows the view, so the byte
# bound fails and every rule still holds (HintsFirst is then vacuous).
with free main FairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' \
  'INVARIANT RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst' \
  'PROPERTIES Refines Completes'
check_flight_model free FlightIteratorHintsFlush pass

# Witnesses: each situation that the properties cover is reachable.
for w in NoPairStop NoReplayGap NoStagedTail NoClose; do
  with "witness-$w" main FairSpec s/^// "INVARIANT $w"
  check_flight_model "witness-$w" Witness "$w"
done
for w in NeverHintStop NoRegularBeforeHint; do
  with "witness-$w" free FairSpec s/^// "INVARIANT $w"
  check_flight_model "witness-$w" Witness "$w"
done
# Four certified direct hint rows can each take a false sample, so a hint
# row can follow an empty text pair, which the client completes at the
# next byte.
with witness-NoHintAfterEmptyText free FairSpec \
  's/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 400, 502}/' \
  'INVARIANT NoHintAfterEmptyText'
check_flight_model witness-NoHintAfterEmptyText Witness NoHintAfterEmptyText
# A flush can end on an empty text pair with a hint still queued, so the
# next bytes the client gets can be hint bytes only (LLP 0143 B6).
with witness-NoEmptyHeaderCut free FairSpec \
  's/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 400, 502}/' \
  'INVARIANT NoEmptyHeaderCut'
check_flight_model witness-NoEmptyHeaderCut Witness NoEmptyHeaderCut
# After hint stops the done row can be submitted while a hint row is still
# queued. That flush does not close (LLP 0143 B7).
with witness-NoDoneWithHintQueued free FairSpec \
  's/^  NCalls = .*/  NCalls = 5/;s/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5}/;s/^  HBytes = .*/  HBytes = {105, 204, 305, 402, 502}/;s/^  NReg = .*/  NReg = 4/;s/^  RPair = .*/  RPair = {3}/;s/^  PBytes = .*/  PBytes = {303}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 402}/' \
  'INVARIANT NoDoneWithHintQueued'
check_flight_model witness-NoDoneWithHintQueued Witness NoDoneWithHintQueued
for w in NoGapCall NoCrossDedupe; do
  with "witness-$w" gap FairSpec s/^// "INVARIANT $w"
  check_flight_model "witness-$w" Witness "$w"
done

# Premise controls. Without the byte bound or an accepting writable a
# regular row can precede a hint (LLP 0135 B5).
with nobound free FairSpec s/^// 'INVARIANT AbsHintsFirst'
check_flight_model nobound Witness AbsHintsFirst
# A staged import prefix moves the view fill into the hint loop.
with prefix main FairSpec 's/^  Prefix = .*/  Prefix = 1/' 'INVARIANT NoHintStop'
check_flight_model prefix FlightIteratorHintsFlush NoHintStop
# With no fairness the request can stall before close.
with noservice main Spec s/^// 'PROPERTY Completes'
check_flight_model noservice FlightIteratorHintsFlush Completes
# If a generator call after a later suspension were admitted, it could
# queue its row after a flush, so even the byte bound would not put it
# before the start row (LLP 0144 B6). This control assumes the admission.
mkdir afteryield
cp FlightOrdinaryHints.tla afteryield/
perl -0pe 's/Call ==\n  \/\\ rendering \/\\ pc <= NCalls\n  \/\\ reg = \(IF pc > NCalls - Gap THEN 1 ELSE 0\)/Call ==\n  \/\\ pc <= NCalls \/\\ (pc > NCalls - Gap => ~rendering \/\\ Idle)\n  \/\\ (pc <= NCalls - Gap => rendering)\n  \/\\ reg = (IF pc > NCalls - Gap THEN NRoot ELSE 0)/; s/  \/\\ pc > \(IF reg = 0 THEN NCalls - Gap ELSE NCalls\)/  \/\\ pc > NCalls - Gap/' \
  FlightIteratorHintsFlush.tla >afteryield/FlightIteratorHintsFlush.tla
grep -q 'THEN NRoot ELSE 0' afteryield/FlightIteratorHintsFlush.tla
grep -q '^  /\\ pc > NCalls - Gap$' afteryield/FlightIteratorHintsFlush.tla
with afteryield/afteryield gap FairSpec s/^// 'INVARIANT HintsFirst'
(cd afteryield && check_flight_model afteryield FlightIteratorHintsFlush HintsFirst)

# LLP 0143 B6: the re-split at the tree size, a wider size, and one with
# 1-byte hint rows and 3-byte regular rows. NoMove shows that a byte moves;
# NaiveSameLog shows that deleting hint bytes alone changes the slices.
check_flight_model resplit FlightHintResplit pass
with resplit-wide resplit Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {2, 3}/' \
  'INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
check_flight_model resplit-wide FlightHintResplit pass
with resplit-short resplit Spec 's/^  EmptyRows = .*/  EmptyRows = {1}/;s/^  NHint = .*/  NHint = 3/;s/^  RLen = .*/  RLen = 3/;s/^  HLen = .*/  HLen = 1/' \
  'INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
check_flight_model resplit-short FlightHintResplit pass
with witness-NoMove resplit Spec s/^// 'INVARIANT NoMove'
check_flight_model witness-NoMove ResplitControl NoMove
with naive resplit Spec s/^// 'INVARIANT NaiveSameLog'
check_flight_model naive ResplitControl NaiveSameLog
