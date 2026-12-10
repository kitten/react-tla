#!/bin/sh
# LLP 0152: finite regressions of record yields beside a scalar return.
# FlightReturnCertificate at six item sequences with every certificate
# invariant that holds with the writer row, and its completion with and
# without the terminal call. FlightReturnDemand at seven profiles with every
# property of LLP 0143, the job and close properties, the refinement to
# FlightReturnCertificate and its invariants under the mapping. Witnesses of
# the C submission, the actual close and the client dispatch of C in
# different orders, of early, eager, late and absent terminal calls, and of
# cuts and hint rows around the writer row. Completion under service and
# demand on the tree profile, with controls. FlightHintResplit with the
# writer row after empty text rows. The mutants are in pnpm check.
# Regressions at fixed sizes, not the proof, and not reachability in
# admitted runs.
# Usage: check-flight-yield-return.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" \
  "$dir/FlightYieldJobs.tla" "$dir/FlightItemLayout.tla" "$dir/FlightYieldCertificate.tla" \
  "$dir/FlightReturnCertificate.tla" "$dir/FlightReturnDemand.tla" \
  "$dir/FlightHintResplit.tla" "$reports/"
cp "$dir/FlightReturnCertificate.cfg" "$reports/cert.cfg"
cp "$dir/FlightReturnDemand.cfg" "$reports/tree.cfg"
cp "$dir/FlightHintResplit.cfg" "$reports/resplit-base.cfg"
cd "$reports"

base='RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst'
mapped='MIdsMonotone MReturnRefs MOwnRefs MDebit MDefsReady MCellIdentity MReservation RWriterReady RDoneCell'
all="INVARIANT $base JobsWhole CloseOrder $mapped"
refs='PROPERTIES Refines RetRefines'
cinv='INVARIANT OwnRefs DefsReady CellIdentity Reservation RIdsMonotone ReturnRefs WriterReady RDebit RDoneCell'

cat >ReturnWitness.tla <<'TLA'
---------------------------- MODULE ReturnWitness ----------------------------
EXTENDS FlightReturnDemand
\* The certificate invariants under the mapping RD.
MIdsMonotone == RD!RIdsMonotone
MReturnRefs == RD!ReturnRefs
MOwnRefs == RD!OwnRefs
MDebit == RD!RDebit
MDefsReady == RD!DefsReady
MCellIdentity == RD!CellIdentity
MReservation == RD!Reservation
\* Each witness is violated when the named situation is reachable.
CRead == \E j \in 1 .. Len(dec) : dec[j] = Done
DoneIs(s) == Len(cl) > NItems /\ cl[NItems + 1].st = s
\* C is submitted, so the debt is zero, and the writable is open: the last
\* entry took a false sample and the close waits for drain.
NoPostponedClose == ~(CSubmitted /\ ~closed /\ ~dest /\ fl = "idle")
\* The client has dispatched C while the close still waits for drain.
NoCReadOpen == ~(CRead /\ ~closed /\ ~dest /\ fl = "idle")
\* ... and a reserved terminal cell initialized there, with chunk U.
NoEagerOpen == ~(DoneIs("init") /\ cl[NItems + 1].lis /\ wst = "init" /\ ~closed /\ ~dest)
\* The writable is closed and the client has not dispatched C.
NoCReadAfterClose == ~(closed /\ ~CRead)
\* ... with a reserved terminal cell.
NoReservedAfterClose == ~(closed /\ ~CRead /\ DoneIs("pending"))
\* C dispatched with no terminal call: the cell and chunk U are resolved.
NoResolvedDone == ~(DoneIs("resolved") /\ wst = "resolved")
\* A terminal call after C initializes the cell and chunk U.
NoLateDone == ~(DoneIs("init") /\ ~cl[NItems + 1].lis /\ wst = "init")
\* Closed, every row read, no terminal call: chunk U waits, r unobserved.
NoWriterWaits == ~(closed /\ rd = Len(wire) /\ CRead /\ wst = "resolved" /\ cr <= NItems)
\* Closed with every row read and every cell and chunk U initialized.
NoAllDone == ~(closed /\ rd = Len(wire) /\ cr = NItems + 1 /\ wst = "init"
  /\ \A c \in 1 .. NItems + 1 : cl[c].st = "init")
LastReg(s) == RIds(s)[Len(RIds(s))]
\* A flush ends with a false sample after the writer row and C queued.
NoCutBetween == ~(fl = "end" /\ ~cap /\ RIds(sub) # <<>> /\ LastReg(sub) = Writer
  /\ rq = <<<<"R", Done>>>>)
\* A hint row on the wire between the writer row and C.
NoHintBetween == ~(\E j, k, m \in 1 .. Len(wire) : j < k /\ k < m
  /\ wire[j] = <<"R", Writer>> /\ wire[k][1] = "H" /\ wire[m] = <<"R", Done>>)
\* Hint rows between an empty text row and the writer row.
NoEmptyHintWriter == ~(\E j, k \in 1 .. Len(wire) :
  /\ j + 1 < k /\ wire[j][1] = "C" /\ RB(wire[j][2]) = 0 /\ wire[k] = <<"R", Writer>>
  /\ \A m \in j + 1 .. k - 1 : wire[m][1] = "H")
=============================================================================
TLA

cat >CertWitness.tla <<'TLA'
---------------------------- MODULE CertWitness ----------------------------
EXTENDS FlightReturnCertificate
\* The terminal cell reserved when the debt is already zero.
NoPendingAtZero == ~(closed /\ tc.st = "pending")
\* The reserved terminal cell initialized at C, with chunk U.
NoEagerDone == ~(tc.st = "init" /\ tc.lis /\ wch = "init")
\* A terminal call after C initializes the cell and chunk U.
NoLateDone == ~(tc.st = "init" /\ ~tc.lis /\ wch = "init")
\* Every row read with the debt zero and chunk U resolved.
NoWriterWaits == ~(closed /\ rd = Len(wire) /\ wch = "resolved")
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
    -e '/^INVARIANT/d' -e '/^PROPERT/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

# The certificate: the tree cfg (an empty text, a record with two fields,
# an empty text, a record with one field: U = 5), three adjacent records,
# a record first with texts between, one record after a text, records of
# three and two fields, and one record alone (U = 3). Every invariant,
# Completes and RTerminates with the terminal call, and the demand-free
# completion without demand.
run cert FlightReturnCertificate pass
cprof() { # label constant-edit
  with "$1" cert RDoneFairSpec "$2" "$cinv" 'PROPERTIES Completes RTerminates'
  run "$1" FlightReturnCertificate pass
  with "$1-drained" cert RProducerFair "$2" 'PROPERTIES Drained RDrained'
  run "$1-drained" FlightReturnCertificate pass
}
cprof cert-main s/^//
cprof cert-adjacent 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/'
cprof cert-first 's/^  NItems = .*/  NItems = 5/;s/^  Recs = .*/  Recs = {102, 301, 501}/'
cprof cert-one 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/'
cprof cert-wide 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/'
cprof cert-single 's/^  NItems = .*/  NItems = 1/;s/^  Recs = .*/  Recs = {101}/'
# Control: with no fairness of the terminal call, RTerminates fails.
with cert-done-unfair cert RFairSpec s/^// 'PROPERTIES RTerminates'
run cert-done-unfair FlightReturnCertificate RTerminates
for w in NoPendingAtZero NoEagerDone NoLateDone NoWriterWaits; do
  with cert-witness-$w cert RFairSpec s/^// "INVARIANT $w"
  run cert-witness-$w CertWitness $w
done

# The concrete model. The tree cfg: a record with one field (entries 3-4),
# an empty text (5), the writer row (6, ID 3) and C (7), one hint call and
# Want = 3. Then Want = 2 and Want = 0; a text then a record (the writer
# after an owner); two records with a text between (ID 5, Want = 4); an
# accepting writable with a direct writer row; a direct C; a generator call
# before the first suspension.
with tree-all tree DSpec s/^// "$all" "$refs"
run tree-all ReturnWitness pass
with want-two tree DSpec 's/^  Want = .*/  Want = 2/' "$all" "$refs"
run want-two ReturnWitness pass
with want-zero tree DSpec 's/^  Want = .*/  Want = 0/' "$all" "$refs"
run want-zero ReturnWitness pass
last='s/^  Recs = .*/  Recs = {201}/;s/^  PBytes = .*/  PBytes = {303, 403}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 404, 505, 605, 706}/'
with record-last tree DSpec "$last" "$all" "$refs"
run record-last ReturnWitness pass
two='s/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {102, 301}/;s/^  PBytes = .*/  PBytes = {303, 403, 603, 703}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 406, 505, 602, 706, 805, 905, 1006}/;s/^  Want = .*/  Want = 4/'
with two-records tree DSpec "$two" "$all" "$refs"
run two-records ReturnWitness pass
with accepting tree DSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {6}/' "$all" "$refs"
run accepting ReturnWitness pass
with direct-done tree DSpec 's/^  RDirect = .*/  RDirect = {7}/' "$all" "$refs"
run direct-done ReturnWitness pass
with gap tree DSpec 's/^  Gap = .*/  Gap = 1/' "$all" "$refs"
run gap ReturnWitness pass

# Witnesses on the tree cfg: the C submission, the actual close and the
# client dispatch of C in each order; the terminal cell early, eager, late
# and absent; a pressure cut between the writer row and C.
for w in NoPostponedClose NoCReadOpen NoEagerOpen NoCReadAfterClose NoReservedAfterClose \
  NoResolvedDone NoLateDone NoWriterWaits NoAllDone NoCutBetween; do
  with witness-$w tree DSpec s/^// "INVARIANT $w"
  run witness-$w ReturnWitness $w
done
# Seven 1-byte direct hint rows and Want = 0, so hint stops can delay hint
# rows past the empty text row and past the writer row.
hints='s/^  NCalls = .*/  NCalls = 7/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5, 6, 7}/;s/^  HBytes = .*/  HBytes = {101, 201, 301, 401, 501, 601, 701}/;s/^  Want = .*/  Want = 0/'
for w in NoHintBetween NoEmptyHintWriter; do
  with witness-$w tree DSpec "$hints" "INVARIANT $w"
  run witness-$w ReturnWitness $w
done

# Completion on the tree cfg. Service and Demand with Want = 3: the
# terminal cell and chunk U initialize, the mapped fairness holds and the
# writable closes. Controls: Want = 2, Service alone and Demand alone each
# fail RTerminates. Service with Want = 0 keeps the demand-free completion.
live='PROPERTIES RTerminates RDrained RProducerFair RDoneFair Completes'
with fair tree DFairSpec s/^// "$live"
run fair FlightReturnDemand pass
with fair-items tree DFairSpec 's/^  Want = .*/  Want = 2/' 'PROPERTIES RTerminates'
run fair-items FlightReturnDemand RTerminates
with fair-no-demand tree ServiceSpec s/^// 'PROPERTIES RetRefines RTerminates'
run fair-no-demand FlightReturnDemand RTerminates
with fair-no-service tree DemandSpec s/^// 'PROPERTIES RetRefines RTerminates'
run fair-no-service FlightReturnDemand RTerminates
with fair-zero tree ServiceSpec 's/^  Want = .*/  Want = 0/' 'PROPERTIES RDrained RProducerFair Completes'
run fair-zero FlightReturnDemand pass

# LLP 0152 B5: row 3 is the writer row after two empty text rows and row 4
# is C; then one empty row before the writer with 1-byte hints.
r='INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
with resplit resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {1, 2}/' "$r"
run resplit FlightHintResplit pass
with resplit-short resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {2}/;s/^  NHint = .*/  NHint = 3/;s/^  HLen = .*/  HLen = 1/' "$r"
run resplit-short FlightHintResplit pass
