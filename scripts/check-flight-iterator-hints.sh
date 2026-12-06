#!/bin/sh
# LLP 0143: main, alt and zero profiles of FlightIteratorHintsFlush under
# FairSpec, a free profile, reachability witnesses and premise controls.
# Each profile also checks Refines against FlightOrdinaryHints. Regressions
# at fixed sizes, not the proof.
# Usage: check-flight-iterator-hints.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" "$reports/"
cp "$dir/FlightIteratorHintsFlush.cfg" "$reports/main.cfg"
cp "$dir/FlightIteratorHintsFlush.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightIteratorHintsFlush.zero.cfg" "$reports/zero.cfg"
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
=============================================================================
TLA

run() { # label module expected
  label=$1 module=$2 expected=$3 status=0
  node "$cli" -workers 4 -config "$label.cfg" "$module.tla" >"$label.log" 2>&1 || status=$?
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

run main FlightIteratorHintsFlush pass
run alt FlightIteratorHintsFlush pass
run zero FlightIteratorHintsFlush pass

# Hint rows of 5, 4 and 2 bytes: the second overflows the view, so the byte
# bound fails and every rule still holds (HintsFirst is then vacuous).
with free main FairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' \
  'INVARIANT RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst' \
  'PROPERTIES Refines Completes'
run free FlightIteratorHintsFlush pass

# Witnesses: each situation that the properties cover is reachable.
for w in NoPairStop NoReplayGap NoStagedTail NoClose; do
  with "witness-$w" main FairSpec s/^// "INVARIANT $w"
  run "witness-$w" Witness "$w"
done
for w in NeverHintStop NoRegularBeforeHint; do
  with "witness-$w" free FairSpec s/^// "INVARIANT $w"
  run "witness-$w" Witness "$w"
done
# Four certified direct hint rows can each take a false sample, so a hint
# row can follow an empty text pair, which the client completes at the
# next byte.
with witness-NoHintAfterEmptyText free FairSpec \
  's/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 400, 502}/' \
  'INVARIANT NoHintAfterEmptyText'
run witness-NoHintAfterEmptyText Witness NoHintAfterEmptyText

# Premise controls. Without the byte bound or an accepting writable a
# regular row can precede a hint (LLP 0135 B5).
with nobound free FairSpec s/^// 'INVARIANT AbsHintsFirst'
run nobound Witness AbsHintsFirst
# A staged import prefix moves the view fill into the hint loop.
with prefix main FairSpec 's/^  Prefix = .*/  Prefix = 1/' 'INVARIANT NoHintStop'
run prefix FlightIteratorHintsFlush NoHintStop
# With no fairness the request can stall before close.
with noservice main Spec s/^// 'PROPERTY Completes'
run noservice FlightIteratorHintsFlush Completes
