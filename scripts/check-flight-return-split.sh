#!/bin/sh
# LLP 0152 B11-B14: finite regressions of the split consumer of record
# yields beside a scalar return. FlightReturnSplitCertificate at four
# profiles with the five split invariants, SListenerLaw and STerminates,
# SDrained under the transport alone, three controls and four witnesses.
# FlightReturnSplitInduction: the one-step check of SInd and the
# reachable-state check at four profiles, and the A5 control.
# FlightReturnSplitRelation: SRel at six profiles of the concrete split
# model. FlightReturnSplitDemand: RSRefines with the five mapped
# invariants at two profiles, a witness of out-of-order attachment, and the
# completion cases of B14 with controls. The mutants are in pnpm check.
# Regressions at fixed sizes, not the proof, and not reachability in
# admitted runs.
# Usage: check-flight-return-split.sh <new report dir>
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
  "$dir/FlightSurplusWordRelation.tla" \
  "$dir/FlightReturnSplitCertificate.tla" "$dir/FlightReturnSplitDemand.tla" \
  "$dir/FlightReturnSplitInduction.tla" "$dir/FlightReturnSplitRelation.tla" "$reports/"
cp "$dir/FlightReturnSplitCertificate.cfg" "$reports/split-cert.cfg"
cp "$dir/FlightReturnSplitDemand.cfg" "$reports/split.cfg"
cp "$dir/FlightReturnSplitInduction.cfg" "$reports/split-ind.cfg"
cd "$reports"

cat >SplitCertWitness.tla <<'TLA'
-------------------------- MODULE SplitCertWitness --------------------------
EXTENDS FlightReturnSplitCertificate
\* Each witness is violated when the named situation is reachable.
\* A handler on the reserved terminal cell before C.
NoMarkedDone == ~(tc.st = "pending" /\ tc.lis)
\* The reserved terminal cell initialized at C, with chunk U.
NoEagerDone == ~(tc.st = "init" /\ tc.lis /\ wch = "init")
\* A then on the resolved terminal cell initializes it and chunk U.
NoLateDone == ~(tc.st = "init" /\ ~tc.lis /\ wch = "init")
\* The terminal cell initialized while a record item cell waits for its then.
NoTerminalFirst == ~(tc.st = "init" /\ \E c \in 1 .. Len(cells) : IsRec(c) /\ cells[c].st = "resolved")
=============================================================================
TLA

cat >SplitDemandWitness.tla <<'TLA'
------------------------- MODULE SplitDemandWitness -------------------------
EXTENDS FlightReturnSplitDemand
\* The concrete terminal cell and chunk U initialized while a record item
\* cell waits for its then.
NoOutOfOrder == ~(Len(cl) > NItems /\ cl[NItems + 1].st = "init" /\ wst = "init"
  /\ \E c \in 1 .. NItems : IsRec(c) /\ cl[c].st = "resolved")
=============================================================================
TLA

# The A5 control of LLP 0152 B12: the induction module with the cell frame
# A5 dropped from SInd and from the per-cell filter of the domain.
sed -e 's/MODULE FlightReturnSplitInduction /MODULE SplitIndNoCell /' \
  -e 's|^  IF c <= wi THEN x.rec = c /\\ x.refs = CellRefs(c) ELSE x.rec = 0 /\\ x.refs = {}$|  TRUE|' \
  FlightReturnSplitInduction.tla >SplitIndNoCell.tla
grep -q '^  TRUE$' SplitIndNoCell.tla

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

sinv='INVARIANT SReservation SDoneCell SWriterReady SDefsReady SCellIdentity'
sall='INVARIANT RSMReservation RSMDoneCell RSMWriterReady RSMDefsReady RSMCellIdentity'

# B11, the certificate: the tree cfg (an empty text, a record with two
# fields, an empty text, a record with one field: U = 5), three adjacent
# records, one record after a text, and records of three and two fields.
# The five invariants, SListenerLaw and STerminates under the three
# obligations, and SDrained under the transport alone.
sprof() { # label constant-edit
  with "$1" split-cert SFullSpec "$2" "$sinv" 'PROPERTIES STerminates SListenerLaw'
  run "$1" FlightReturnSplitCertificate pass
  with "$1-drained" split-cert STransportSpec "$2" 'PROPERTIES SDrained'
  run "$1-drained" FlightReturnSplitCertificate pass
}
sprof split-cert-main s/^//
sprof split-cert-adjacent 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/'
sprof split-cert-one 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/'
sprof split-cert-wide 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/'
# B14 item 2: without any one obligation STerminates fails.
for s in SCallSpec SHandlerSpec SUntransportedSpec; do
  with split-cert-ctl-$s split-cert $s s/^// 'PROPERTIES STerminates'
  run split-cert-ctl-$s FlightReturnSplitCertificate STerminates
done
for w in NoMarkedDone NoEagerDone NoLateDone NoTerminalFirst; do
  with split-cert-witness-$w split-cert SSpec s/^// "INVARIANT $w"
  run split-cert-witness-$w SplitCertWitness $w
done

# B12: one SNext step from every SInd state of a finite domain, reachable
# or not, with SListenerLaw on the step; then SInd and SListenerLaw on the
# reachable states of SSpec.
iprof() { # label constant-edit
  sed -e "$2" split-ind.cfg >"$1.cfg"
  run "$1" FlightReturnSplitInduction pass
  sed -e "$2" -e '/^INIT /d' -e 's/^NEXT .*/SPECIFICATION ReachSpec/' split-ind.cfg >"$1-reach.cfg"
  run "$1-reach" FlightReturnSplitInduction pass
}
iprof split-ind-tree s/^//
iprof split-ind-adjacent 's/^  Recs = .*/  Recs = {101, 202, 301}/'
iprof split-ind-one 's/^  Recs = .*/  Recs = {201}/'
iprof split-ind-wide 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/'
# The A5 control: without the cell frame, one step from SInd on two
# records of one field each breaks SDefsReady.
sed -e 's/^  NItems = .*/  NItems = 2/' \
  -e 's/^  Recs = .*/  Recs = {101, 201}/' -e 's/^INVARIANT .*/INVARIANT SDefsReady/' \
  -e '/^PROPERT/d' split-ind.cfg >split-ind-no-cell-frame.cfg
run split-ind-no-cell-frame SplitIndNoCell SDefsReady

# B13: SRel on the reachable states of SplitSpec: the tree cfg (a record
# with one field, an empty text, the writer row at ID 3 and C, Want = 3), a
# record last, two records with a text between (U = 5, Want = 4), seven
# 1-byte direct hint rows with Want = 0, a generator call before the first
# suspension, and an accepting writable with a direct writer row.
last='s/^  Recs = .*/  Recs = {201}/;s/^  PBytes = .*/  PBytes = {303, 403}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 404, 505, 605, 706}/'
two='s/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {102, 301}/;s/^  PBytes = .*/  PBytes = {303, 403, 603, 703}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 406, 505, 602, 706, 805, 905, 1006}/;s/^  Want = .*/  Want = 4/'
hints='s/^  NCalls = .*/  NCalls = 7/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5, 6, 7}/;s/^  HBytes = .*/  HBytes = {101, 201, 301, 401, 501, 601, 701}/;s/^  Want = .*/  Want = 0/'
srel() { # label constant-edit
  with "$1" split SplitSpec "$2" 'INVARIANT SRel'
  run "$1" FlightReturnSplitRelation pass
}
srel split-relation s/^//
srel split-relation-last "$last"
srel split-relation-two "$two"
srel split-relation-hints "$hints"
srel split-relation-gap 's/^  Gap = .*/  Gap = 1/'
srel split-relation-accepting 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {6}/'

# B11 and B13: RSRefines with the five mapped invariants on the tree cfg
# and with a record last; out-of-order attachment on the tree cfg.
with split-refines split SplitSpec s/^// "$sall" 'PROPERTY RSRefines'
run split-refines FlightReturnSplitDemand pass
with split-refines-last split SplitSpec "$last" "$sall" 'PROPERTY RSRefines'
run split-refines-last FlightReturnSplitDemand pass
with split-witness-NoOutOfOrder split SplitSpec s/^// 'INVARIANT NoOutOfOrder'
run split-witness-NoOutOfOrder SplitDemandWitness NoOutOfOrder

# B14 items 3-5 on the tree cfg: SFairSpec with Want = 3 gives
# RSMTerminates and RSMFair; each pair of obligations alone fails
# RSMTerminates; SServiceSpec gives RSMDrained and RSMTransport at Want = 3
# and Want = 1; SFairSpec at Want = 1 fails RSMFair.
with split-fair split SFairSpec s/^// 'PROPERTIES RSMTerminates RSMFair'
run split-fair FlightReturnSplitDemand pass
for s in SCallSpec SHandlerSpec SUnservedSpec; do
  with split-ctl-$s split $s s/^// 'PROPERTIES RSMTerminates'
  run split-ctl-$s FlightReturnSplitDemand RSMTerminates
done
with split-service split SServiceSpec s/^// 'PROPERTIES RSMDrained RSMTransport'
run split-service FlightReturnSplitDemand pass
with split-service-one split SServiceSpec 's/^  Want = .*/  Want = 1/' 'PROPERTIES RSMDrained RSMTransport'
run split-service-one FlightReturnSplitDemand pass
with split-fair-low split SFairSpec 's/^  Want = .*/  Want = 1/' 'PROPERTIES RSMFair'
run split-fair-low FlightReturnSplitDemand RSMFair
