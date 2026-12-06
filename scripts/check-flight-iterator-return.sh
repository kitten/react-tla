#!/bin/sh
# LLP 0145: FlightIteratorReturn under RetFairSpec with every property of
# LLP 0143 and the two return properties, at the tree profile and at
# no-yield, accepting, gap and free profiles. Then reachability witnesses,
# a split-job control and FlightHintResplit with the writer row after the
# empty text rows. Regressions at fixed sizes, not the proof.
# Usage: check-flight-iterator-return.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" \
  "$dir/FlightIteratorReturn.tla" "$dir/FlightHintResplit.tla" "$reports/"
cp "$dir/FlightIteratorReturn.cfg" "$reports/tree.cfg"
cp "$dir/FlightHintResplit.cfg" "$reports/resplit-base.cfg"
cd "$reports"

all='INVARIANT RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst WriterWithDone WriterBeforeDone'
live='PROPERTIES Refines Completes'

# Each witness is violated when the named situation is reachable.
cat >Witness.tla <<'TLA'
------------------------------ MODULE Witness ------------------------------
EXTENDS FlightIteratorReturn
NoWriterCut == ~(fl = "end" /\ ~cap /\ sub # <<>>
  /\ sub[Len(sub)] = WriterRow /\ rq # <<>>)
NoHintBetween == ~(\E j, k \in 1 .. Len(wire) :
  /\ wire[j] = WriterRow /\ wire[k] = Done
  /\ \E m \in j + 1 .. k - 1 : wire[m][1] = "H")
NoEmptyHintWriter == ~(\E j, k \in 1 .. Len(wire) :
  /\ j + 1 < k /\ wire[j][1] = "C" /\ RB(wire[j][2]) = 0
  /\ wire[k] = WriterRow /\ \A m \in j + 1 .. k - 1 : wire[m][1] = "H")
NoDoneWithHintQueued == ~(fl = "end" /\ reg = NReg /\ rq = <<>> /\ hq # <<>>)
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

# The tree profile: two text yields, the second empty, then the writer and
# the done row. Then every rule of LLP 0143 on the same profile.
run tree FlightIteratorReturn pass
with main tree RetFairSpec s/^// "$all" "$live"
run main FlightIteratorReturn pass
# No yields: the start row, the root model row, the writer and the done row.
z='s/^  NReg = .*/  NReg = 4/;s/^  RPair = .*/  RPair = {}/;s/^  PBytes = .*/  PBytes = {}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 402}/'
with noyield tree RetFairSpec "$z" "$all" "$live"
run noyield FlightIteratorReturn pass
# An accepting writable, a direct hint row and a direct writer row.
with alt tree RetFairSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {5}/' "$all" "$live"
run alt FlightIteratorReturn pass
# LLP 0144: calls 3 and 4 run in the generator before it first suspends.
with gap tree RetFairSpec 's/^  Gap = .*/  Gap = 2/' "$all" "$live"
run gap FlightIteratorReturn pass
# Hint rows of 5, 4 and 2 bytes: no byte bound, HintsFirst is vacuous.
with free tree RetFairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' "$all" "$live"
run free FlightIteratorReturn pass

# Witnesses. A flush can stop on the writer row with the done row queued.
with witness-NoWriterCut free RetFairSpec s/^// 'INVARIANT NoWriterCut'
run witness-NoWriterCut Witness NoWriterCut
# Four direct hint rows that each take a false sample, and no yields: a
# hint row can fall between the writer row and the done row.
d='s/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4}/'
with witness-NoHintBetween free RetFairSpec "$d;$z" 'INVARIANT NoHintBetween'
run witness-NoHintBetween Witness NoHintBetween
# One empty yield: hint rows can follow it, so the next regular row, and
# the first byte that completes the empty row, is the writer row.
with witness-NoEmptyHintWriter free RetFairSpec \
  "$d;s/^  NReg = .*/  NReg = 5/;s/^  RPair = .*/  RPair = {3}/;s/^  PBytes = .*/  PBytes = {303}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 502}/" \
  'INVARIANT NoEmptyHintWriter'
run witness-NoEmptyHintWriter Witness NoEmptyHintWriter
# After hint stops the writer row and the done row can be submitted while a
# hint row is still queued. That flush does not close (LLP 0143 B7).
with witness-NoDoneWithHintQueued free RetFairSpec \
  "$d;$z;s/^  NCalls = .*/  NCalls = 5/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5}/;s/^  HBytes = .*/  HBytes = {105, 204, 305, 402, 502}/" \
  'INVARIANT NoDoneWithHintQueued'
run witness-NoDoneWithHintQueued Witness NoDoneWithHintQueued

# Control: without the atomic done job a flush can submit the writer row
# before the done row is queued.
with splitjob free FairSpec s/^// 'INVARIANT WriterWithDone'
run splitjob FlightIteratorReturn WriterWithDone

# LLP 0145 B6: row 3 is the writer row after two empty text rows and row 4
# is the done row; then one empty row before the writer with 1-byte hints.
r='INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
with resplit resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {1, 2}/' "$r"
run resplit FlightHintResplit pass
with resplit-short resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {2}/;s/^  NHint = .*/  NHint = 3/;s/^  HLen = .*/  HLen = 1/' "$r"
run resplit-short FlightHintResplit pass
