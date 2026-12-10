#!/bin/sh
# LLP 0151: finite regressions of the many-record-yield induction.
# FlightPublicationBlocks under BlocksFairSpec with every property of LLP 0143,
# the five block properties, the refinement to FlightYieldCertificate and the
# certificate invariants under its mapping, at two and three record yield
# blocks with and without text between them. Each profile authors only the
# item sequence (NItems, Recs) and byte sizes; the entries, pairs and blocks
# are derived. FlightYieldCertificate under FairSpec at several item
# sequences. The mapped fairness and demand-free completion at three
# profiles, with controls that fail them. Then model witnesses, split-job
# controls and the named mutants of yield-induction.mutants.mjs.
# FlightYieldDemand adds a consumer that calls next() Want times and a client
# with its own cells, objects and definitions: the refinement with demand,
# the mapped reservation, readiness and identity, demand-dependent completion
# under explicit service and demand fairness, controls that fail it, and
# witnesses of reserved, eager and lazy cells. The consumer can also call
# next() for the terminal ordinal NItems + 1, before or after the client
# dispatches C: the terminal cell, its completion under service and demand,
# witnesses of early and late terminal demand, and controls. Regressions
# at fixed sizes, not the proof for every number of yields, and not
# reachability in admitted runs.
# Usage: check-flight-yield-induction.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" \
  "$dir/FlightPublicationBlocks.tla" "$dir/FlightYieldCertificate.tla" \
  "$dir/FlightYieldJobs.tla" "$dir/FlightItemLayout.tla" "$dir/FlightYieldDemand.tla" "$reports/"
cp "$dir/FlightPublicationBlocks.cfg" "$reports/tree.cfg"
cp "$dir/FlightYieldCertificate.cfg" "$reports/cert.cfg"
cp "$dir/FlightYieldDemand.cfg" "$reports/demand.cfg"
cd "$reports"

mapped='YIdsMonotone YOwnRefs YDebit YDefsReady YCellIdentity'
all="INVARIANT RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst BlocksWhole BlocksInteriorPressure BlocksNoClose OwnersAfterDefs BlocksInOrder $mapped"
live='PROPERTIES Refines Completes YieldRefines'
call='INVARIANT IdsMonotone OwnRefs Debit DefsReady CellIdentity Reservation DoneCell'
clive='PROPERTIES Completes Drained'

# Each witness is violated when the named situation is reachable. B1 and B2
# are the first and the second block of Spans.
cat >Witness.tla <<'TLA'
------------------------------ MODULE Witness ------------------------------
EXTENDS FlightPublicationBlocks
B1 == CHOOSE b \in Spans : \A c \in Spans : First(b) <= First(c)
B2 == CHOOSE b \in Spans \ {B1} : \A c \in Spans \ {B1} : First(b) <= First(c)
LastReg(s) == RIds(s)[Len(RIds(s))]
\* A pressure cut after the first entry of the second block, with the rest of
\* that block queued and the whole first block submitted.
NoCutInSecond == ~(fl = "end" /\ ~cap /\ RIds(sub) # <<>>
  /\ LastReg(sub) = First(B2) /\ Queued(B2) /\ ~Queued(B1))
\* The second block is pushed while part of the first is still queued.
NoTwoBlocksQueued == ~(Queued(B1) /\ Queued(B2))
\* ... while the whole first block is still queued.
NoBothWholeQueued == ~(\A k \in Block(B1) \cup Block(B2) :
  \E j \in 1 .. Len(rq) : rq[j][2] = k)
\* One flush, after a drain, submits the tail of the first block and entries
\* of the second.
NoFlushAcrossBlocks == ~(fl = "end" /\ (\E j \in 1 .. Len(sub) : In(B1, sub[j]))
  /\ (\E j \in 1 .. Len(sub) : In(B2, sub[j])) /\ ~In(B1, sub[1]))
\* At the boundary after the first owner a flush ends with an empty queue
\* before the next entry is pushed, or with a false sample and the next entry
\* queued.
NoEmptyCutBetween == ~(fl = "end" /\ cap /\ RIds(sub) # <<>>
  /\ LastReg(sub) = Last(B1) /\ rq = <<>> /\ reg = Last(B1))
NoPressureBetween == ~(fl = "end" /\ ~cap /\ RIds(sub) # <<>>
  /\ LastReg(sub) = Last(B1) /\ rq # <<>>)
\* Hint rows between an empty text row and the first byte of the second block.
NoEmptyHintSecond == ~(\E j, k \in 1 .. Len(wire) :
  /\ j + 1 < k /\ wire[j][1] = "C" /\ RB(wire[j][2]) = 0
  /\ wire[k][1] # "C" /\ wire[k][2] = First(B2)
  /\ \A m \in j + 1 .. k - 1 : wire[m][1] = "H")
=============================================================================
TLA

cat >CertWitness.tla <<'TLA'
---------------------------- MODULE CertWitness ----------------------------
EXTENDS FlightYieldCertificate
R1 == CHOOSE i \in 1 .. NItems : IsRec(i) /\ \A j \in 1 .. i - 1 : ~IsRec(j)
R2 == CHOOSE i \in R1 + 1 .. NItems : IsRec(i) /\ \A j \in R1 + 1 .. i - 1 : ~IsRec(j)
QueuedJob(i) == \E j \in 1 .. Len(q) : q[j].job = i
\* A flush stops after a pair of the second record with the rest of its block
\* queued and the whole first block accepted.
NoCutInSecond == ~(Len(wire) > 0 /\ wire[Len(wire)].k = "T"
  /\ wire[Len(wire)].job = R2 /\ q # <<>> /\ Head(q).job = R2 /\ ~QueuedJob(R1))
\* Rows of two record jobs are queued at once.
NoTwoBlocksQueued == ~(QueuedJob(R1) /\ QueuedJob(R2))
\* A reader reserved the cell of the second record and its yield row is
\* accepted but not read, so the cell initializes inside that row.
NoEagerSecond == ~(Len(cells) >= R2 /\ cells[R2].st = "pending"
  /\ \E j \in rd + 1 .. Len(wire) : wire[j].k = "Y" /\ wire[j].job = R2)
\* The cell of the second record is resolved with no listener.
NoLazySecond == ~(Len(cells) >= R2 /\ cells[R2].st = "resolved")
\* The terminal call reserves the terminal cell before C is read, the reserved
\* cell initializes at C, or C resolves it and a later call initializes it.
NoEarlyDone == ~(tc.st = "pending")
NoEagerDone == ~(tc.st = "init" /\ tc.lis)
NoLateDone == ~(tc.st = "init" /\ ~tc.lis)
=============================================================================
TLA

cat >DemandWitness.tla <<'TLA'
--------------------------- MODULE DemandWitness ---------------------------
EXTENDS FlightYieldDemand
RecCell(c) == IsRec(c) /\ c <= Len(cl)
\* A reader reserved a record cell before its row.
NoReservedRecord == ~(\E c \in 1 .. NItems : RecCell(c) /\ cl[c].st = "pending")
\* A reserved record cell initialized eagerly at its row.
NoEagerRecord == ~(\E c \in 1 .. NItems : RecCell(c) /\ cl[c].st = "init" /\ cl[c].lis)
\* A resolved record cell initialized lazily at its read.
NoLazyRecord == ~(\E c \in 1 .. NItems : RecCell(c) /\ cl[c].st = "init" /\ ~cl[c].lis)
\* A record row read with no reader: the cell is resolved and waits.
NoResolvedRecord == ~(\E c \in 1 .. NItems : RecCell(c) /\ cl[c].st = "resolved")
\* A reserved text cell written at its row.
NoReservedText == ~(\E c \in 1 .. NItems :
  ~IsRec(c) /\ c <= Len(cl) /\ cl[c].st = "init" /\ cl[c].lis)
\* Two record cells hold two objects.
NoTwoObjects == ~(alloc = 2)
\* Closed with every row read and every item cell read and initialized.
NoAllInit == ~(closed /\ rd = Len(wire) /\ cr >= NItems /\ Len(cl) >= NItems
  /\ \A c \in 1 .. NItems : cl[c].st = "init")
Done == NItems + 1
DoneIs(s) == Len(cl) >= Done /\ cl[Done].st = s
\* The terminal call before the client dispatches C: a reserved terminal cell.
NoEarlyDone == ~DoneIs("pending")
\* ... also after the server has closed the request.
NoPendingAfterClose == ~(closed /\ DoneIs("pending"))
\* The reserved terminal cell initialized at the dispatch of C.
NoEagerDone == ~(DoneIs("init") /\ cl[Done].lis)
\* C dispatched with no terminal call yet: the terminal cell is resolved.
NoResolvedDone == ~DoneIs("resolved")
\* A terminal call after C initializes the resolved terminal cell.
NoLateDone == ~(DoneIs("init") /\ ~cl[Done].lis)
\* Every call through the terminal ordinal outstanding, none settled.
NoAllOutstanding == ~(cr = Done /\ Len(cl) = Done /\ \A c \in 1 .. Done : cl[c].st = "pending")
\* Closed with every row read and every cell, terminal too, initialized.
NoAllDone == ~(closed /\ rd = Len(wire) /\ cr = Done /\ Len(cl) = Done
  /\ \A c \in 1 .. Done : cl[c].st = "init")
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
    action)
      test "$status" != 0
      grep -Eq '^Error: Action property line .* of module FlightYieldCertificate is violated' "$label.log" ;;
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

# The tree profile: an empty text yield, a record yield with two long
# fields (derived entries 4-6), an empty text yield, a record yield with one
# long field (entries 8-9) and C. Then every rule of LLP 0143 on it.
run tree FlightPublicationBlocks pass
with main tree BlocksFairSpec s/^// "$all" "$live"
run main FlightPublicationBlocks pass
# Two adjacent record yields with no text between them.
adj='s/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {202, 301}/;s/^  PBytes = .*/  PBytes = {303, 403, 503, 703}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 606, 705, 806, 902}/'
with adjacent tree BlocksFairSpec "$adj" "$all" "$live"
run adjacent FlightPublicationBlocks pass
# A record yield first, a nonempty text yield, a second record yield.
fy='s/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 301}/;s/^  PBytes = .*/  PBytes = {303, 503, 603}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 406, 502, 605, 706, 802}/'
with first-yield tree BlocksFairSpec "$fy" "$all" "$live"
run first-yield FlightPublicationBlocks pass
# Three record yields of one long field each, with empty text yields
# before the first and between the second and the third.
three='s/^  NItems = .*/  NItems = 5/;s/^  Recs = .*/  Recs = {201, 301, 501}/;s/^  PBytes = .*/  PBytes = {303, 403, 603, 803, 903}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 506, 605, 706, 800, 905, 1006, 1102}/'
with three tree BlocksFairSpec "$three" "$all" "$live"
run three FlightPublicationBlocks pass
# Contents of the second block that overflow the staged view, that are
# direct, and a direct second owner; an accepting writable, generator calls
# and free hint sizes.
with wide tree BlocksFairSpec 's/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 606, 700, 808, 906, 1002}/' "$all" "$live"
run wide FlightPublicationBlocks pass
with direct tree BlocksFairSpec 's/^  RDirect = .*/  RDirect = {4, 8}/' "$all" "$live"
run direct FlightPublicationBlocks pass
with owner-direct tree BlocksFairSpec 's/^  RDirect = .*/  RDirect = {6, 9}/' "$all" "$live"
run owner-direct FlightPublicationBlocks pass
with accepting tree BlocksFairSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {5}/' "$all" "$live"
run accepting FlightPublicationBlocks pass
with gap tree BlocksFairSpec 's/^  Gap = .*/  Gap = 2/' "$all" "$live"
run gap FlightPublicationBlocks pass
with free tree BlocksFairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' "$all" "$live"
run free FlightPublicationBlocks pass

# The certificate: two records (p = 2, 1) with text between; three adjacent
# records; a record first and texts between; one record (LLP 0150); and
# records with three and two fields.
run cert FlightYieldCertificate pass
with cert-main cert FairSpec s/^// "$call" "$clive"
run cert-main FlightYieldCertificate pass
with cert-adjacent cert FairSpec 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/' "$call" "$clive"
run cert-adjacent FlightYieldCertificate pass
with cert-first cert FairSpec 's/^  NItems = .*/  NItems = 5/;s/^  Recs = .*/  Recs = {102, 301, 501}/' "$call" "$clive"
run cert-first FlightYieldCertificate pass
with cert-one cert FairSpec 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/' "$call" "$clive"
run cert-one FlightYieldCertificate pass
with cert-wide cert FairSpec 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/' "$call" "$clive"
run cert-wide FlightYieldCertificate pass
# Demand through the terminal ordinal on three of them, and a control: with
# no fairness of the terminal call, Terminates fails.
cdone='PROPERTIES Completes Terminates'
with cert-done-main cert DoneFairSpec s/^// "$call" "$cdone"
run cert-done-main FlightYieldCertificate pass
with cert-done-adjacent cert DoneFairSpec 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/' "$call" "$cdone"
run cert-done-adjacent FlightYieldCertificate pass
with cert-done-one cert DoneFairSpec 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/' "$call" "$cdone"
run cert-done-one FlightYieldCertificate pass
with cert-done-unfair cert FairSpec s/^// 'PROPERTIES Terminates'
run cert-done-unfair FlightYieldCertificate Terminates

# Witnesses on the transport model: a pressure cut inside the second block,
# the second block pushed while the first is partly or wholly queued, one
# flush across both blocks, both cuts after the first owner, and hint rows
# between the empty text row and the second block. Model states, not
# reachability in admitted runs.
for w in NoCutInSecond NoTwoBlocksQueued NoBothWholeQueued NoFlushAcrossBlocks NoEmptyCutBetween NoPressureBetween; do
  with witness-$w free BlocksFairSpec s/^// "INVARIANT $w"
  run witness-$w Witness $w
done
# The first-yield profile with an empty text row 5 between the blocks and
# seven 1-byte direct hints, so hint stops can delay hint rows past row 5.
eh="$fy;s/^  RBytes = .*/  RBytes = {102, 203, 305, 406, 500, 605, 706, 802}/;s/^  NCalls = .*/  NCalls = 7/;s/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5, 6, 7}/;s/^  HBytes = .*/  HBytes = {101, 201, 301, 401, 501, 601, 701}/"
with witness-NoEmptyHintSecond tree BlocksFairSpec "$eh" 'INVARIANT NoEmptyHintSecond'
run witness-NoEmptyHintSecond Witness NoEmptyHintSecond

# Witnesses on the certificate: a cut inside the second block, two blocks
# queued at once, and the second record cell initialized eagerly at its
# row or resolved lazily; the terminal cell reserved, initialized at C, or
# initialized by a call after C.
for w in NoCutInSecond NoTwoBlocksQueued NoEagerSecond NoLazySecond NoEarlyDone NoEagerDone NoLateDone; do
  with cert-witness-$w cert FairSpec s/^// "INVARIANT $w"
  run cert-witness-$w CertWitness $w
done

# Controls: without the atomic jobs a flush can submit a strict prefix of a
# block with the rest not yet queued, and the blocks no longer refine the
# certificate.
with splitjob free FairSpec s/^// 'INVARIANT BlocksWhole'
run splitjob FlightPublicationBlocks BlocksWhole
with splitjob-refines free FairSpec s/^// 'PROPERTY YieldRefines'
run splitjob-refines FlightPublicationBlocks action

# The mapped fairness and the demand-free completion under BlocksFairSpec on
# the tree, adjacent and three profiles. Controls: without fairness, and
# with a client that never reads the done row, both fail while the safety
# refinement still holds.
with fair-main tree BlocksFairSpec s/^// 'PROPERTIES YieldFair YDrained'
run fair-main FlightPublicationBlocks pass
with fair-adjacent tree BlocksFairSpec "$adj" 'PROPERTIES YieldFair YDrained'
run fair-adjacent FlightPublicationBlocks pass
with fair-three tree BlocksFairSpec "$three" 'PROPERTIES YieldFair YDrained'
run fair-three FlightPublicationBlocks pass
with fair-unfair tree BlocksSpec s/^// 'PROPERTIES YieldRefines YieldFair'
run fair-unfair FlightPublicationBlocks YieldFair
with drained-unfair tree BlocksSpec s/^// 'PROPERTIES YieldRefines YDrained'
run drained-unfair FlightPublicationBlocks YDrained
mkdir unread-done
cp FlightOrdinaryHints.tla FlightPublicationBlocks.tla FlightYieldCertificate.tla \
  FlightYieldJobs.tla FlightItemLayout.tla unread-done/
sed 's/^  \/\\ rd < Len(wire) \/\\ Lead(wire\[rd + 1\])$/& \/\\ wire[rd + 1][2] # NReg/' \
  FlightIteratorHintsFlush.tla >unread-done/FlightIteratorHintsFlush.tla
grep -q '# NReg$' unread-done/FlightIteratorHintsFlush.tla
with unread-done/unread-done tree BlocksFairSpec s/^// 'PROPERTIES YieldRefines YieldFair'
(cd unread-done && run unread-done FlightPublicationBlocks YieldFair)
with unread-done/unread-done-drained tree BlocksFairSpec s/^// 'PROPERTIES YieldRefines YDrained'
(cd unread-done && run unread-done-drained FlightPublicationBlocks YDrained)

# Demand. The tree cfg of FlightYieldDemand: a record with two fields, a text
# and a record with one field, one hint call and Want = 4, the last call for
# the terminal ordinal; and Want = 3 there, item calls only. Then the tree
# items of FlightPublicationBlocks with one hint call and Want = 5, 4 and 2.
# Each checks the refinement with demand and the mapped reservation,
# readiness, identity and terminal cell.
dinv='INVARIANT DReservation DDefsReady DCellIdentity DDoneCell'
dref='PROPERTY DemandRefines'
four='s/^  NItems = .*/  NItems = 4/;s/^  Recs = .*/  Recs = {202, 401}/;s/^  PBytes = .*/  PBytes = {303, 403, 503, 703, 803}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 606, 700, 805, 906, 1002}/'
run demand FlightYieldDemand pass
with demand-items demand DSpec 's/^  Want = .*/  Want = 3/' "$dinv" "$dref"
run demand-items FlightYieldDemand pass
with demand-four-done demand DSpec "$four;s/^  Want = .*/  Want = 5/" "$dinv" "$dref"
run demand-four-done FlightYieldDemand pass
with demand-four demand DSpec "$four;s/^  Want = .*/  Want = 4/" "$dinv" "$dref"
run demand-four FlightYieldDemand pass
with demand-four-two demand DSpec "$four;s/^  Want = .*/  Want = 2/" "$dinv" "$dref"
run demand-four-two FlightYieldDemand pass
# Want = 0 keeps the demand-free profile: the client state is then a
# function of dec, and the distinct state count equals that of
# FlightPublicationBlocks on the same constants.
with demand-zero demand DSpec 's/^  Want = .*/  Want = 0/' "$dinv" "$dref"
run demand-zero FlightYieldDemand pass
sed -e 's/^SPECIFICATION .*/SPECIFICATION BlocksSpec/' -e '/^  Want = /d' -e '/^INVARIANT/d' \
  -e '/^PROPERT/d' demand.cfg >blocks-zero.cfg
printf '%s\n' "INVARIANT $mapped" 'PROPERTY YieldRefines' >>blocks-zero.cfg
run blocks-zero FlightPublicationBlocks pass
count() { sed -n 's/^[0-9]* states generated, \([0-9]*\) distinct states found, 0 states left on queue\.$/\1/p' "$1.log"; }
test -n "$(count demand-zero)"
test "$(count demand-zero)" = "$(count blocks-zero)"
printf 'demand-zero = blocks-zero: %s distinct states\n' "$(count demand-zero)"

# Witnesses on the demand model: a reserved record cell, eager and lazy
# record initialization, a resolved record that waits, a reserved text, two
# objects, and a closed run with every cell read and initialized. Terminal:
# reserved before C (also after the server close), initialized at C,
# resolved at C, initialized by a call after C, every call outstanding at
# once, and a closed run with the terminal cell initialized.
for w in NoReservedRecord NoEagerRecord NoLazyRecord NoResolvedRecord NoReservedText NoTwoObjects NoAllInit \
  NoEarlyDone NoPendingAfterClose NoEagerDone NoResolvedDone NoLateDone NoAllOutstanding NoAllDone; do
  with demand-witness-$w demand DSpec s/^// "INVARIANT $w"
  run demand-witness-$w DemandWitness $w
done

# Completion with demand. Service is the fairness of BlocksFairSpec, Demand
# the weak fairness of the consumer's calls. With both and Want = NItems + 1,
# DCompletes, DTerminates and the mapped fairness with demand hold; with
# Want = NItems, DCompletes and DDemandFair hold and DTerminates and
# DDoneFair fail. Controls: service without Demand, Demand without service
# and Want = NItems - 1 each fail DCompletes; Want = NItems - 1 also fails
# DDemandFair; service without Demand, Demand without service and a client
# that leaves a reserved terminal cell unsettled at C each fail DTerminates.
# DDrained and DProducerFair hold under service at every Want.
dlive='PROPERTIES DCompletes DDemandFair DDrained DProducerFair'
# DDoneFair retains DemandRefines (also checked above under DSpec on the
# same constants). Under that certificate Spec, bounded progress gives a
# constant suffix. ProducerQuiescent disables Yield, Return, Flush and Read
# there, and ri > NItems disables both Demand and DemandDone. The guards are
# exact, so this is equivalent to all six original DFair* conjuncts together.
# Keep the separately named controls below, including the raw DFairDone.
with demand-fair demand DFairSpec s/^// \
  'PROPERTIES DCompletes DDrained DTerminates DDoneFair'
consts() { sed -e '/^SPECIFICATION /d' -e '/^INVARIANT/d' -e '/^PROPERT/d' "$1.cfg"; }
test "$(consts demand-fair)" = "$(consts demand)"
grep -q '^SPECIFICATION DSpec$' demand.cfg
grep -q '^PROPERTY DemandRefines$' demand.cfg
run demand-fair FlightYieldDemand pass
with demand-fair-items demand DFairSpec 's/^  Want = .*/  Want = 3/' "$dlive"
run demand-fair-items FlightYieldDemand pass
with demand-items-terminates demand DFairSpec 's/^  Want = .*/  Want = 3/' 'PROPERTIES DTerminates'
run demand-items-terminates FlightYieldDemand DTerminates
with demand-items-donefair demand DFairSpec 's/^  Want = .*/  Want = 3/' 'PROPERTIES DDoneFair'
run demand-items-donefair FlightYieldDemand DDoneFair
with demand-items-fairdone demand DFairSpec 's/^  Want = .*/  Want = 3/' 'PROPERTIES DFairDone'
run demand-items-fairdone FlightYieldDemand DFairDone
with demand-fair-short demand DFairSpec 's/^  Want = .*/  Want = 2/' 'PROPERTIES DDrained DProducerFair'
run demand-fair-short FlightYieldDemand pass
with demand-fair-zero demand ServiceSpec 's/^  Want = .*/  Want = 0/' 'PROPERTIES DDrained DProducerFair'
run demand-fair-zero FlightYieldDemand pass
with demand-short-completes demand DFairSpec 's/^  Want = .*/  Want = 2/' 'PROPERTIES DCompletes'
run demand-short-completes FlightYieldDemand DCompletes
with demand-short-fair demand DFairSpec 's/^  Want = .*/  Want = 2/' 'PROPERTIES DDemandFair'
run demand-short-fair FlightYieldDemand DDemandFair
with demand-no-demand demand ServiceSpec s/^// 'PROPERTIES DemandRefines DCompletes'
run demand-no-demand FlightYieldDemand DCompletes
with demand-no-service demand DemandSpec s/^// 'PROPERTIES DemandRefines DCompletes'
run demand-no-service FlightYieldDemand DCompletes
with demand-no-demand-done demand ServiceSpec s/^// 'PROPERTIES DemandRefines DTerminates'
run demand-no-demand-done FlightYieldDemand DTerminates
with demand-no-service-done demand DemandSpec s/^// 'PROPERTIES DemandRefines DTerminates'
run demand-no-service-done FlightYieldDemand DTerminates
mkdir done-unsettled
cp FlightOrdinaryHints.tla FlightIteratorHintsFlush.tla FlightPublicationBlocks.tla \
  FlightYieldCertificate.tla FlightYieldJobs.tla FlightItemLayout.tla done-unsettled/
awk '/^    \[\] IsDone\(k\) ->$/ { d = 1 } d && /THEN \[cl EXCEPT/ { sub(/THEN \[cl EXCEPT.*$/, "THEN cl"); d = 0 } { print }' \
  FlightYieldDemand.tla >done-unsettled/FlightYieldDemand.tla
test "$(grep -c 'THEN cl$' done-unsettled/FlightYieldDemand.tla)" = 1
with done-unsettled/done-unsettled demand DFairSpec s/^// 'PROPERTIES DTerminates'
(cd done-unsettled && run done-unsettled FlightYieldDemand DTerminates)
# The four items under Service and Demand, with no hint call and an
# accepting writable to keep the liveness check practical: Want = 5 passes,
# Want = 4 fails DTerminates.
fourl="$four;s/^  NCalls = .*/  NCalls = 0/;s/^  HBytes = .*/  HBytes = {}/;s/^  HDirect = .*/  HDirect = {}/;s/^  Accepting = .*/  Accepting = TRUE/"
with demand-four-fair demand DFairSpec "$fourl;s/^  Want = .*/  Want = 5/" "$dlive DTerminates DDoneFair"
run demand-four-fair FlightYieldDemand pass
with demand-four-items-terminates demand DFairSpec "$fourl;s/^  Want = .*/  Want = 4/" 'PROPERTIES DTerminates'
run demand-four-items-terminates FlightYieldDemand DTerminates

# The named mutants, each on its module's tree cfg with its one property.
node --input-type=module - "$dir/yield-induction.mutants.mjs" <<'JS' >mutants.list
import { pathToFileURL } from 'node:url';
const { default: list } = await import(pathToFileURL(process.argv[2]).href);
for (const m of list) {
  const module = (m.module ?? m.file).replace(/\.tla$/, '');
  const base = { FlightYieldCertificate: 'cert', FlightYieldDemand: 'demand' }[module] ?? 'tree';
  const section = ['Completes', 'YieldRefines', 'DemandRefines'].includes(m.property) ? 'PROPERTIES' : 'INVARIANT';
  console.log([m.name, module, m.property, base, section].join(' '));
}
JS
while read -r name module property base section; do
  mkdir "$name"
  cp FlightOrdinaryHints.tla FlightIteratorHintsFlush.tla FlightPublicationBlocks.tla \
    FlightYieldCertificate.tla FlightYieldJobs.tla FlightItemLayout.tla FlightYieldDemand.tla "$name/"
  node --input-type=module - "$dir/yield-induction.mutants.mjs" "$name" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { default: list } = await import(pathToFileURL(process.argv[2]).href);
const m = list.find((x) => x.name === process.argv[3]);
const path = `${m.name}/${m.file}`;
const text = readFileSync(path, 'utf8');
if (text.split(m.find).length !== 2) throw new Error(`${m.name}: no single match`);
writeFileSync(path, text.replace(m.find, () => m.replace));
JS
  spec=$(sed -n 's/^SPECIFICATION //p' "$base.cfg")
  with "$name/$name" "$base" "$spec" s/^// "$section $property"
  expect=$property
  case $property in YieldRefines | DemandRefines) expect=action ;; esac
  (cd "$name" && run "$name" "$module" "$expect")
done <mutants.list
