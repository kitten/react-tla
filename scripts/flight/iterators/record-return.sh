#!/bin/sh
# LLP 0153: finite regressions of record yields beside a distinct fresh flat
# record return with scalar and long text fields. FlightRecordReturnCertificate
# at nine profiles with every certificate invariant, and its completion with
# and without the terminal call. FlightRecordReturnDemand at eleven profiles
# with every property of LLP 0143, the job and close properties, the
# refinement to FlightRecordReturnCertificate and its invariants under the
# mapping. Witnesses of the C submission, the actual close and the client
# dispatch of C in different orders, of early, eager, late and absent
# terminal calls beside record cells, and of cuts and hint rows inside the
# done job. Completion under service and demand on the tree profile, with
# controls. FlightHintResplit with a return pair after empty text rows. The
# mutants are in pnpm check. Regressions at fixed sizes, not the proof, and
# not reachability in admitted runs. The record section also runs the split
# consumer of LLP 0153 B11 and its certificate, the one-step and
# reachable checks of SInd of LLP 0153 B12 with the A5 control, and the
# concrete relation SRel of LLP 0153 B13, and the lower-Want cases and
# the ENABLED probe of LLP 0153 B14. The text section runs the
# long text return of LLP 0154 on the same models with RetText.
# Usage: pnpm flight record-return -- <new-report-dir> [record|text]
#   [--quick] [--jobs N] [--java WORKERS] [--list] [label...]
# With no options this runs every case of the section in order. --quick
# leaves out the deep cases; labels select cases and fail when one names no
# case; either one is a partial run and says so. --jobs runs N cases at once,
# each in its own directory. --java runs the cases in java_ok on Nix Java
# TLC 2.19 with WORKERS workers and the rest on the default engine
# (scripts/model/model-engine.sh). --list prints the cases and runs none. See
# scripts/model/check-iteration.md.
set -eu
test "$#" -ge 1
out=$1
shift
section=record
if test "$#" -gt 0; then
  case $1 in record|text) section=$1; shift ;; -*) ;; *) exit 2 ;; esac
fi
quick= jobs=1 java= list= selected=
while test "$#" -gt 0; do
  case $1 in
    --quick) quick=1 ;;
    --list) list=1 ;;
    --jobs) test "$#" -ge 2; jobs=$2; shift ;;
    --java) test "$#" -ge 2; java=$2; shift ;;
    -*) echo "unknown option $1" >&2; exit 2 ;;
    *) selected="$selected $1" ;;
  esac
  shift
done
case $jobs in ''|0*|*[!0-9]*) echo "--jobs takes a positive integer" >&2; exit 2 ;; esac
case $java in *[!0-9]*|0*) echo "--java takes a positive worker count" >&2; exit 2 ;; esac
# Cases that took over 150 s each in the sealed run of the full sections at
# 00dfa89 (tla-ts 0.0.10, -workers 4). --quick does not run them.
deep='split-refines-two split-fair two-records split-service fair resplit resplit-short
  text-two-records text-fair'
# Cases with the same verdict and distinct state count on Java TLC 2.19 as
# on tla-ts at 00dfa89 (scripts/model/check-iteration.md).
java_ok='split-refines split-terminal-first text-split-refines'
mkdir "$out"
reports=$(cd "$out" && pwd)
if test -n "$selected"; then
  sh "$0" "$reports/cases" "$section" --list >"$reports/cases.txt"
  for l in $selected; do
    grep -Fqx -e "$l" "$reports/cases.txt" || { echo "no $section case $l" >&2; exit 2; }
  done
fi
if test -n "$java"; then
  tlaplus=$(nix build --no-link --print-out-paths nixpkgs#tlaplus)
  jar=$tlaplus/share/java/tla2tools.jar
  jvm=$(sed -n 's/^exec "\([^"]*\)".*/\1/p' "$tlaplus/bin/tlc")
  test -f "$jar" && test -x "$jvm"
fi
flight_helpers=$(dirname -- "$0")/../shared
. "$flight_helpers/worker.sh"
root=$flight_root
dir=$root/tree/l4/flight-wire
. "$root/scripts/model/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" \
  "$dir/FlightYieldJobs.tla" "$dir/FlightItemLayout.tla" "$dir/FlightSurplusEntryRows.tla" \
  "$dir/FlightYieldCertificate.tla" "$dir/FlightRecordReturnCertificate.tla" "$dir/FlightRecordReturnDemand.tla" \
  "$dir/FlightRecordReturnSplitCertificate.tla" "$dir/FlightRecordReturnSplitDemand.tla" \
  "$dir/FlightRecordReturnSplitCache.tla" "$dir/FlightRecordReturnSplitInduction.tla" "$dir/FlightRecordReturnSplitRelation.tla" \
  "$dir/FlightHintResplit.tla" "$reports/"
cp "$dir/FlightRecordReturnCertificate.cfg" "$reports/cert.cfg"
cp "$dir/FlightRecordReturnDemand.cfg" "$reports/tree.cfg"
cp "$dir/FlightRecordReturnCertificate.alt.cfg" "$reports/cert-text.cfg"
cp "$dir/FlightRecordReturnDemand.alt.cfg" "$reports/text.cfg"
cp "$dir/FlightRecordReturnSplitCertificate.cfg" "$reports/split-cert.cfg"
cp "$dir/FlightRecordReturnSplitCertificate.alt.cfg" "$reports/split-cert-text.cfg"
cp "$dir/FlightRecordReturnSplitDemand.cfg" "$reports/split.cfg"
cp "$dir/FlightRecordReturnSplitDemand.alt.cfg" "$reports/split-text.cfg"
cp "$dir/FlightRecordReturnSplitInduction.cfg" "$reports/split-ind.cfg"
cp "$dir/FlightHintResplit.cfg" "$reports/resplit-base.cfg"
cd "$reports"

base='RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst'
mapped='MIdsMonotone MReturnRefs MOwnRefs MDebit MReservation QMWriterReady QMDefsReady QMCellIdentity QMDoneCell'
all="INVARIANT $base QJobsWhole QCloseOrder $mapped TerminalLast"
refs='PROPERTIES Refines QRefines'
cinv='INVARIANT OwnRefs Reservation QIdsMonotone QReturnRefs QWriterReady QDefsReady QCellIdentity QDebit QDoneCell'

cat >RecordReturnWitness.tla <<'TLA'
------------------------- MODULE RecordReturnWitness -------------------------
EXTENDS FlightRecordReturnDemand
\* The certificate invariants under the mapping QD.
MIdsMonotone == QD!QIdsMonotone
MReturnRefs == QD!QReturnRefs
MOwnRefs == QD!OwnRefs
MDebit == QD!QDebit
MReservation == QD!Reservation
\* Each witness is violated when the named situation is reachable.
CRead == \E j \in 1 .. Len(dec) : dec[j] = Done
DoneIs(s) == Len(cl) > NItems /\ cl[NItems + 1].st = s
\* C is submitted, so the debt is zero, and the writable is open: the last
\* entry took a false sample and the close waits for drain.
NoPostponedClose == ~(CSubmitted /\ ~closed /\ ~dest /\ fl = "idle")
\* The client has dispatched C while the close still waits for drain.
NoCReadOpen == ~(CRead /\ ~closed /\ ~dest /\ fl = "idle")
\* ... and a reserved terminal cell initialized there, with its object.
NoEagerOpen == ~(DoneIs("init") /\ cl[NItems + 1].lis /\ wst = "init" /\ (RetText \/ tobj > 0)
  /\ ~closed /\ ~dest)
\* The writable is closed and the client has not dispatched C.
NoCReadAfterClose == ~(closed /\ ~CRead)
\* ... with a reserved terminal cell.
NoReservedAfterClose == ~(closed /\ ~CRead /\ DoneIs("pending"))
\* C dispatched with no terminal call: the cell and chunk U are resolved.
NoResolvedDone == ~(DoneIs("resolved") /\ wst = "resolved")
\* A terminal call after C initializes the cell and chunk U, with its object
\* (a record) or its text (RetText).
NoLateDone == ~(DoneIs("init") /\ ~cl[NItems + 1].lis /\ wst = "init" /\ (RetText \/ tobj > 0))
\* The terminal object beside an initialized record cell object.
NoTwoKinds == ~(tobj > 0 /\ \E c \in 1 .. NItems : cl[c].val > 0)
\* A checked invariant of DSpec only, not a witness: the terminal object is
\* made after every record cell object. It holds only for this consumer,
\* whose call attaches a resolve handler at once. Under SplitSpec it is a
\* witness.
TerminalLast == tobj > 0 => \A c \in 1 .. NItems : cl[c].val < tobj
\* The text terminal value beside a record cell object, with no object made
\* for the terminal (RetText).
NoTextBeside == ~(DoneIs("init") /\ wst = "init" /\ tobj = 0
  /\ \E c \in 1 .. NItems : cl[c].val > 0)
\* Closed, every row read, no terminal call: chunk U waits, r unobserved.
NoWriterWaits == ~(closed /\ rd = Len(wire) /\ CRead /\ wst = "resolved" /\ cr <= NItems)
\* Closed with every row read and every cell and chunk U initialized.
NoAllDone == ~(closed /\ rd = Len(wire) /\ cr = NItems + 1 /\ wst = "init"
  /\ \A c \in 1 .. NItems + 1 : cl[c].st = "init")
LastReg(s) == RIds(s)[Len(RIds(s))]
\* A flush ends with a false sample after the last return pair, with the
\* writer row and C queued.
NoCutAfterPair == ~(fl = "end" /\ ~cap /\ RetP > 0 /\ RIds(sub) # <<>>
  /\ LastReg(sub) = Writer - 1 /\ RIds(rq) = <<Writer, Done>>)
\* A flush ends with a false sample after the writer row, with C queued.
NoCutBetween == ~(fl = "end" /\ ~cap /\ RIds(sub) # <<>> /\ LastReg(sub) = Writer
  /\ rq = <<<<"R", Done>>>>)
\* A hint row on the wire between the last return pair and the writer row.
NoHintInReturn == ~(\E j, k, m \in 1 .. Len(wire) : j < k /\ k < m
  /\ wire[j] = <<"C", Writer - 1>> /\ wire[k][1] = "H" /\ wire[m] = <<"R", Writer>>)
\* Hint rows between an empty text row and the first entry of the done job.
NoEmptyHintRet == ~(\E j, k \in 1 .. Len(wire) :
  /\ j + 1 < k /\ wire[j][1] = "C" /\ RB(wire[j][2]) = 0 /\ wire[j][2] < RetStart
  /\ wire[k] \in {<<"P", RetStart>>, <<"R", RetStart>>}
  /\ \A m \in j + 1 .. k - 1 : wire[m][1] = "H")
=============================================================================
TLA

cat >RecordCertWitness.tla <<'TLA'
-------------------------- MODULE RecordCertWitness --------------------------
EXTENDS FlightRecordReturnCertificate
\* The terminal cell reserved when the debt is already zero.
NoPendingAtZero == ~(closed /\ tc.st = "pending")
\* The reserved terminal cell initialized at C, with chunk U and its object.
NoEagerDone == ~(tc.st = "init" /\ tc.lis /\ wch = "init" /\ (RetText \/ tval > 0))
\* A terminal call after C initializes the cell and chunk U.
NoLateDone == ~(tc.st = "init" /\ ~tc.lis /\ wch = "init" /\ (RetText \/ tval > 0))
\* Every row read with the debt zero and chunk U resolved.
NoWriterWaits == ~(closed /\ rd = Len(wire) /\ wch = "resolved")
\* The terminal object beside two record cell objects.
NoThreeObjects == ~(tval > 0 /\ Cardinality({c \in 1 .. Len(cells) : cells[c].val > 0}) >= 2)
\* The text terminal value beside two record cell objects, with no new object.
NoTextBeside == ~(wch = "init" /\ tval = 0 /\ Cardinality({c \in 1 .. Len(cells) : cells[c].val > 0}) >= 2)
=============================================================================
TLA

cat >SplitCertWitness.tla <<'TLA'
--------------------------- MODULE SplitCertWitness ---------------------------
EXTENDS FlightRecordReturnSplitCertificate
\* The terminal cell initialized while a record cell is still resolved.
NoTerminalFirst == ~(tc.st = "init" /\ \E c \in 1 .. Len(cells) : cells[c].st = "resolved")
\* A later record cell initialized while an earlier one is still resolved.
NoOutOfOrder == ~(\E c, d \in 1 .. Len(cells) : c < d /\ cells[c].st = "resolved"
  /\ cells[d].st = "init" /\ IsRec(d))
\* Every row read and every call made, with no then: the terminal cell and
\* chunk U stay resolved.
NoCalledUnobserved == ~(closed /\ rd = Len(wire) /\ ri = NItems + 1 /\ tc.st = "resolved"
  /\ wch = "resolved")
\* The terminal cell reserved with no resolve listener and C next.
NoReservedBareAtC == ~(tc.st = "pending" /\ ~tc.lis /\ rd < Len(wire) /\ wire[rd + 1].k = "C")
\* A then with a resolve callback before C: the cell initializes at C.
NoSplitEager == ~(tc.st = "init" /\ tc.lis)
\* A then after C initializes the cell.
NoSplitLate == ~(tc.st = "init" /\ ~tc.lis)
=============================================================================
TLA

cat >SplitDemandWitness.tla <<'TLA'
-------------------------- MODULE SplitDemandWitness --------------------------
EXTENDS FlightRecordReturnSplitDemand
DoneIs(s) == Len(cl) > NItems /\ cl[NItems + 1].st = s
\* The terminal cell initialized while a record cell is still resolved.
NoTerminalFirst == ~(DoneIs("init") /\ \E c \in 1 .. NItems : cl[c].st = "resolved")
\* A later record cell initialized while an earlier one is still resolved.
NoOutOfOrder == ~(\E c, d \in 1 .. Min(Len(cl), NItems) : c < d /\ cl[c].st = "resolved"
  /\ cl[d].st = "init" /\ IsOwner(cl[d].row))
\* Every row read and every call made, with no then on the terminal cell.
NoCalledUnobserved == ~(closed /\ rd = Len(wire) /\ cr = NItems + 1 /\ DoneIs("resolved")
  /\ wst = "resolved")
=============================================================================
TLA

# Each case runs in check, which reports its result through its status and
# does not rely on set -e, so that it can run in the background.
check() { # label module expected
  label=$1 module=$2 expected=$3 status=0 dir=$reports ok=
  if test "$jobs" != 1; then
    dir=$reports/run/$label
    mkdir -p "$dir"
    for f in "$reports"/*.tla; do ln -s "$f" "$dir/"; done
    cp "$label.cfg" "$dir/"
  fi
  start=$(date +%s)
  case " $java_ok " in
    *" $label "*) engine=${java:+java} ;;
    *) engine= ;;
  esac
  if test "$engine" = java; then
    mkdir "$dir/$label.jtmp"
    (cd "$dir" && "$jvm" -XX:+UseParallelGC -Djava.io.tmpdir="$dir/$label.jtmp" -cp "$jar" tlc2.TLC \
      -workers "$java" -metadir "$dir/$label.meta" -config "$label.cfg" "$module.tla") >"$label.log" 2>&1 || status=$?
    rm -rf "$dir/$label.jtmp" "$dir/$label.meta"
  else
    (cd "$dir" && engine_tlc 4 "" "$label.cfg" "$module.tla") >"$label.log" 2>&1 || status=$?
  fi
  printf '%s\n' "$(( $(date +%s) - start ))" >"$label.seconds"
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass) test "$status" = 0 && grep -q 'Model checking completed. No error has been found' "$label.log" && ok=1 ;;
    *) test "$status" != 0 &&
      grep -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log" && ok=1 ;;
  esac
  if test "$engine" = java && ! grep -q '^TLC2 Version 2\.19 ' "$label.log"; then ok=; fi
  if test -z "$ok"; then
    printf '%s: %s UNEXPECTED (exit %s), see %s.log\n' "$label" "$expected" "$status" "$label" >&2
    return 1
  fi
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '%s\n' "${engine:+(Java TLC) }"
}

total=0 ran=0 matched= notrun= order=
if test "$jobs" != 1; then
  mkfifo "$reports/slots"
  exec 3<>"$reports/slots"
  i=0
  while test "$i" -lt "$jobs"; do printf '\n' >&3; i=$((i + 1)); done
fi
run() { # label module expected
  total=$((total + 1))
  if test -n "$list"; then printf '%s\n' "$1"; return 0; fi
  if test -n "$selected"; then
    case " $selected " in *" $1 "*) matched="$matched $1" ;; *) return 0 ;; esac
  elif test -n "$quick"; then
    case " $(echo $deep) " in *" $1 "*) notrun="$notrun $1"; return 0 ;; esac
  fi
  ran=$((ran + 1))
  if test "$jobs" = 1; then
    check "$@"
    return
  fi
  order="$order $1"
  read -r token <&3
  ( if check "$@" >"$1.line" 2>&1; then echo 0; else echo 1; fi >"$1.verdict"; printf '\n' >&3 ) &
}

finish() {
  test -z "$list" || return 0
  failed=
  if test "$jobs" != 1; then
    wait
    for l in $order; do
      cat "$l.line"
      test "$(cat "$l.verdict")" = 0 || failed=1
    done
    rm -rf "$reports/run" "$reports/slots"
  fi
  test -z "$failed" || exit 1
  if test -n "$selected$quick"; then
    for l in $notrun; do echo "NOT RUN (deep) $l"; done
    echo "PARTIAL RUN of the $section section: $ran of $total cases ran. This is not a section pass."
  fi
  if test -n "$java" || test "$jobs" != 1; then
    echo "NON-DEFAULT RUN of the $section section: jobs=$jobs, Java workers=${java:-off}. This is not the default gate command."
  fi
}

with() { # label base spec constant-edit checks...
  label=$1 base=$2 spec=$3 edit=$4
  shift 4
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e '/^PROPERT/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

# Profile edits shared by both sections: a record last; two records with a
# text between (U = 5, Want = 4); seven 1-byte direct hint rows with
# Want = 0; the completion properties.
last='s/^  Recs = .*/  Recs = {201}/;s/^  PBytes = .*/  PBytes = {303, 403, 603}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 404, 505, 605, 705, 806}/'
two='s/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {102, 301}/;s/^  PBytes = .*/  PBytes = {303, 403, 603, 703, 903}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 406, 505, 602, 706, 805, 905, 1005, 1106}/;s/^  Want = .*/  Want = 4/'
hints='s/^  NCalls = .*/  NCalls = 7/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5, 6, 7}/;s/^  HBytes = .*/  HBytes = {101, 201, 301, 401, 501, 601, 701}/;s/^  Want = .*/  Want = 0/'
live='PROPERTIES QMTerminates QMDrained QMProducerFair QMDoneFair Completes'
# The split invariants of LLP 0153 B11, on the certificate and mapped.
sinv='INVARIANT SReservation SDoneCell SWriterReady SDefsReady SCellIdentity'
sall='INVARIANT QSMReservation QSMDoneCell QSMWriterReady QSMDefsReady QSMCellIdentity'
# LLP 0153 B12: one SNext step from every SInd state of a finite domain,
# reachable or not, with SListenerLaw on the step; then SInd and
# SListenerLaw on the reachable states of SSpec.
iprof() { # label constant-edit
  sed -e "$2" split-ind.cfg >"$1.cfg"
  run "$1" FlightRecordReturnSplitInduction pass
  sed -e "$2" -e '/^INIT /d' -e 's/^NEXT .*/SPECIFICATION ReachSpec/' split-ind.cfg >"$1-reach.cfg"
  run "$1-reach" FlightRecordReturnSplitInduction pass
}

if test "$section" = record; then
# The certificate: the tree cfg (an empty text, a record with two fields, an
# empty text, a record with one field, and a return with two long fields:
# U = 5, return definitions 6 and 7); the tree items with a return of scalar
# fields only and with one long field; three adjacent records; a record
# first with texts between; one record after a text; records of three and
# two fields with a return of three long fields; one record alone with a
# scalar-field return (U = 3) and with one long field. Every invariant,
# Completes and QTerminates with the terminal call, and the demand-free
# completion without demand.
run cert FlightRecordReturnCertificate pass
cprof() { # label constant-edit
  with "$1" cert QDoneFairSpec "$2" "$cinv" 'PROPERTIES Completes QTerminates'
  run "$1" FlightRecordReturnCertificate pass
  with "$1-drained" cert QProducerFair "$2" 'PROPERTIES Drained QDrained'
  run "$1-drained" FlightRecordReturnCertificate pass
}
cprof cert-main s/^//
cprof cert-scalar 's/^  RetP = .*/  RetP = 0/'
cprof cert-one-field 's/^  RetP = .*/  RetP = 1/'
cprof cert-adjacent 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/'
cprof cert-first 's/^  NItems = .*/  NItems = 5/;s/^  Recs = .*/  Recs = {102, 301, 501}/;s/^  RetP = .*/  RetP = 1/'
cprof cert-one 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/'
cprof cert-wide 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/;s/^  RetP = .*/  RetP = 3/'
cprof cert-single 's/^  NItems = .*/  NItems = 1/;s/^  Recs = .*/  Recs = {101}/;s/^  RetP = .*/  RetP = 0/'
cprof cert-single-field 's/^  NItems = .*/  NItems = 1/;s/^  Recs = .*/  Recs = {101}/;s/^  RetP = .*/  RetP = 1/'
# Control: with no fairness of the terminal call, QTerminates fails.
with cert-done-unfair cert QFairSpec s/^// 'PROPERTIES QTerminates'
run cert-done-unfair FlightRecordReturnCertificate QTerminates
for w in NoPendingAtZero NoEagerDone NoLateDone NoWriterWaits NoThreeObjects; do
  with cert-witness-$w cert QFairSpec s/^// "INVARIANT $w"
  run cert-witness-$w RecordCertWitness $w
done

# The concrete model. The tree cfg: a record with one field (entries 3-4),
# an empty text (5), the return pair (6, ID 4), the writer row (7, ID 3) and
# C (8), one hint call and Want = 3. Then Want = 2 and Want = 0; a return of
# scalar fields only (writer row 6 directly after the empty text row); a
# return with two long fields; a text then a record; two records with a
# text between (U = 5, Want = 4); an accepting writable with a direct
# return content and a direct writer row; a direct C; a generator call
# before the first suspension.
with tree-all tree DSpec s/^// "$all" "$refs"
run tree-all RecordReturnWitness pass
with want-two tree DSpec 's/^  Want = .*/  Want = 2/' "$all" "$refs"
run want-two RecordReturnWitness pass
with want-zero tree DSpec 's/^  Want = .*/  Want = 0/' "$all" "$refs"
run want-zero RecordReturnWitness pass
scalar='s/^  RetP = .*/  RetP = 0/;s/^  PBytes = .*/  PBytes = {303, 503}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 404, 500, 605, 706}/'
with scalar tree DSpec "$scalar" "$all" "$refs"
run scalar RecordReturnWitness pass
wide='s/^  RetP = .*/  RetP = 2/;s/^  PBytes = .*/  PBytes = {303, 503, 603, 703}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 404, 500, 605, 704, 805, 906}/;s/^  Want = .*/  Want = 2/'
with wide tree DSpec "$wide" "$all" "$refs"
run wide RecordReturnWitness pass
with record-last tree DSpec "$last" "$all" "$refs"
run record-last RecordReturnWitness pass
with two-records tree DSpec "$two" "$all" "$refs"
run two-records RecordReturnWitness pass
with accepting tree DSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {6, 7}/' "$all" "$refs"
run accepting RecordReturnWitness pass
with direct-content tree DSpec 's/^  RDirect = .*/  RDirect = {6}/' "$all" "$refs"
run direct-content RecordReturnWitness pass
with direct-done tree DSpec 's/^  RDirect = .*/  RDirect = {8}/' "$all" "$refs"
run direct-done RecordReturnWitness pass
with gap tree DSpec 's/^  Gap = .*/  Gap = 1/' "$all" "$refs"
run gap RecordReturnWitness pass

# Witnesses on the tree cfg: the C submission, the actual close and the
# client dispatch of C in each order; the terminal cell early, eager, late
# and absent; the terminal object beside a record cell object; pressure
# cuts after the return pair and after the writer row.
for w in NoPostponedClose NoCReadOpen NoEagerOpen NoCReadAfterClose NoReservedAfterClose \
  NoResolvedDone NoLateDone NoTwoKinds NoWriterWaits NoAllDone \
  NoCutAfterPair NoCutBetween; do
  with witness-$w tree DSpec s/^// "INVARIANT $w"
  run witness-$w RecordReturnWitness $w
done
# Seven 1-byte direct hint rows and Want = 0, so hint stops can delay hint
# rows past the empty text row and past the return pair.
for w in NoHintInReturn NoEmptyHintRet; do
  with witness-$w tree DSpec "$hints" "INVARIANT $w"
  run witness-$w RecordReturnWitness $w
done

# Completion on the tree cfg. Service and Demand with Want = 3: the
# terminal cell, chunk U and the return definition initialize, the mapped
# fairness holds and the writable closes. Controls: Want = 2, Service alone
# and Demand alone each fail QMTerminates. Service with Want = 0 keeps the
# demand-free completion.
with fair tree DFairSpec s/^// "$live"
run fair FlightRecordReturnDemand pass
with fair-items tree DFairSpec 's/^  Want = .*/  Want = 2/' 'PROPERTIES QMTerminates'
run fair-items FlightRecordReturnDemand QMTerminates
with fair-no-demand tree ServiceSpec s/^// 'PROPERTIES QRefines QMTerminates'
run fair-no-demand FlightRecordReturnDemand QMTerminates
with fair-no-service tree DemandSpec s/^// 'PROPERTIES QRefines QMTerminates'
run fair-no-service FlightRecordReturnDemand QMTerminates
with fair-zero tree ServiceSpec 's/^  Want = .*/  Want = 0/' 'PROPERTIES QMDrained QMProducerFair Completes'
run fair-zero FlightRecordReturnDemand pass

# LLP 0153 B8: row 3 is the return pair after two empty text rows, row 4 the
# writer row and row 5 C; then one empty row before the return pair with
# 1-byte hints.
r='INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
with resplit resplit-base Spec 's/^  NReg = .*/  NReg = 5/;s/^  EmptyRows = .*/  EmptyRows = {1, 2}/' "$r"
run resplit FlightHintResplit pass
with resplit-short resplit-base Spec 's/^  NReg = .*/  NReg = 5/;s/^  EmptyRows = .*/  EmptyRows = {2}/;s/^  NHint = .*/  NHint = 3/;s/^  HLen = .*/  HLen = 1/' "$r"
run resplit-short FlightHintResplit pass

# LLP 0153 B4: the split consumer. Each call reserves or returns a cell
# with no listener, and each first then comes later, in any order. The
# terminal object can then be made before a record cell object, so
# TerminalLast fails, while the identity and readiness invariants under the
# mapping hold.
with split-identity tree SplitSpec s/^// 'INVARIANT QMCellIdentity QMDefsReady'
run split-identity RecordReturnWitness pass
with split-two tree SplitSpec "$two" 'INVARIANT QMCellIdentity QMDefsReady'
run split-two RecordReturnWitness pass
with split-terminal-first tree SplitSpec s/^// 'INVARIANT TerminalLast'
run split-terminal-first RecordReturnWitness TerminalLast

# LLP 0153 B11: the split certificate on four profiles (the tree, three
# adjacent records, one record alone, records of three and two fields)
# with its invariants, STerminates under the transport, call and handler
# obligations, and SDrained under transport alone. Controls: STerminates
# fails without each obligation. Witnesses of out-of-order attachment.
sprof() { # label base constant-edit
  with "$1" "$2" SFullSpec "$3" "$sinv" 'PROPERTIES STerminates'
  run "$1" FlightRecordReturnSplitCertificate pass
  with "$1-drained" "$2" STransportSpec "$3" 'PROPERTIES SDrained'
  run "$1-drained" FlightRecordReturnSplitCertificate pass
}
sprof split-cert-main split-cert s/^//
sprof split-cert-adjacent split-cert 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/'
sprof split-cert-one split-cert 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/'
sprof split-cert-wide split-cert 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/;s/^  RetP = .*/  RetP = 3/'
for s in STransportSpec SCallSpec SHandlerSpec SUntransportedSpec; do
  with split-cert-ctl-$s split-cert $s s/^// 'PROPERTIES STerminates'
  run split-cert-ctl-$s FlightRecordReturnSplitCertificate STerminates
done
for w in NoTerminalFirst NoOutOfOrder NoCalledUnobserved NoReservedBareAtC NoSplitEager NoSplitLate; do
  with split-cert-witness-$w split-cert SSpec s/^// "INVARIANT $w"
  run split-cert-witness-$w SplitCertWitness $w
done
# LLP 0153 B12 on the four split certificate profiles.
iprof split-ind-main 's/^  NItems = .*/  NItems = 4/;s/^  Recs = .*/  Recs = {202, 401}/;s/^  RetP = .*/  RetP = 2/'
iprof split-ind-adjacent 's/^  Recs = .*/  Recs = {101, 202, 301}/;s/^  RetP = .*/  RetP = 2/'
iprof split-ind-one 's/^  Recs = .*/  Recs = {201}/;s/^  RetP = .*/  RetP = 2/'
iprof split-ind-wide 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/;s/^  RetP = .*/  RetP = 3/'
# The control of A5 (AuxCell): the step check with AuxCell dropped from SInd
# and from the domain, on two records of one field and a return of scalar
# fields only. A step from an SInd state then sets the bad flag.
sed -e 's/MODULE FlightRecordReturnSplitInduction /MODULE SplitIndNoCell /' \
  -e 's/^  IF c <= wi THEN x.rec = c .*/  TRUE/' FlightRecordReturnSplitInduction.tla >SplitIndNoCell.tla
grep -q '^  TRUE$' SplitIndNoCell.tla
sed -e 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {101, 201}/;s/^  RetP = .*/  RetP = 0/' \
  -e 's/^INVARIANT .*/INVARIANT SDefsReady/' -e '/^PROPERT/d' split-ind.cfg >split-ind-no-cell-frame.cfg
run split-ind-no-cell-frame SplitIndNoCell SDefsReady

# The concrete split model: the refinement and the mapped invariants on the
# tree profile, then witnesses, then completion under Service, SCallsC and
# SHandlersC with the mapped obligations. Controls: without each one,
# QSMTerminates fails. Service alone keeps the demand-free completion.
with split-refines split SplitSpec s/^// "$sall" 'PROPERTY QSRefines'
run split-refines FlightRecordReturnSplitDemand pass
# The refinement and the mapped invariants on two records with a text
# between (U = 5, Want = 4). CacheSpec is SplitSpec with a history variable
# for the QS image. The checks are the same certificate checks on that image.
with split-refines-two split CacheSpec "$two" \
  'INVARIANT CacheReservation CacheDoneCell CacheWriterReady CacheDefsReady CacheCellIdentity' \
  'PROPERTY CacheRefines'
run split-refines-two FlightRecordReturnSplitCache pass
# LLP 0153 B13: the concrete relation SRel on the reachable states of
# SplitSpec: the tree, two records with a text between, seven direct hint
# rows, a return of scalar fields, a generator call and an accepting
# writable with direct chunks.
srel() { # label constant-edit
  with "$1" split SplitSpec "$2" 'INVARIANT SRel'
  run "$1" FlightRecordReturnSplitRelation pass
}
srel split-relation s/^//
srel split-relation-two "$two"
srel split-relation-hints "$hints"
srel split-relation-scalar "$scalar"
srel split-relation-gap 's/^  Gap = .*/  Gap = 1/'
srel split-relation-accepting 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {6, 7}/'
for w in NoTerminalFirst NoCalledUnobserved; do
  with split-witness-$w split SplitSpec s/^// "INVARIANT $w"
  run split-witness-$w SplitDemandWitness $w
done
with split-witness-NoOutOfOrder split SplitSpec "$two" 'INVARIANT NoOutOfOrder'
run split-witness-NoOutOfOrder SplitDemandWitness NoOutOfOrder
with split-fair split SFairSpec s/^// 'PROPERTIES QSMTerminates QSMFair'
run split-fair FlightRecordReturnSplitDemand pass
for s in SCallSpec SHandlerSpec SUnservedSpec; do
  with split-ctl-$s split $s s/^// 'PROPERTIES QSMTerminates'
  run split-ctl-$s FlightRecordReturnSplitDemand QSMTerminates
done
with split-service split SServiceSpec s/^// 'PROPERTIES QSMDrained QSMTransport'
run split-service FlightRecordReturnSplitDemand pass
# LLP 0153 B14: a lower Want keeps the transport (Want = 1, Service) and
# loses the mapped call fairness (Want = 1, all three obligations).
with split-service-one split SServiceSpec 's/^  Want = .*/  Want = 1/' 'PROPERTIES QSMDrained QSMTransport'
run split-service-one FlightRecordReturnSplitDemand pass
with split-fair-low split SFairSpec 's/^  Want = .*/  Want = 1/' 'PROPERTIES QSMFair'
run split-fair-low FlightRecordReturnSplitDemand QSMFair
# LLP 0153 B14: how the checker reads ENABLED in a fairness conjunct of an
# instantiated spec. The image is the constant 0 and the model only
# stutters, so no concrete step can increment it. P0 fails: ENABLED is
# read on the image, not as the enablement of a concrete step.
cat >EnabledAbs.tla <<'TLA'
-------------------------------- MODULE EnabledAbs --------------------------------
EXTENDS Naturals
VARIABLE a
Inc == a' = a + 1
ASpec == a = 0 /\ [][Inc]_a /\ WF_a(Inc)
=============================================================================
TLA
cat >EnabledImage.tla <<'TLA'
------------------------------- MODULE EnabledImage -------------------------------
EXTENDS Naturals
VARIABLE c
CSpec == c = 0 /\ [][c' = c]_c
I0 == INSTANCE EnabledAbs WITH a <- 0 * c
P0 == I0!ASpec
=============================================================================
TLA
printf 'SPECIFICATION CSpec\nPROPERTY P0\n' >enabled-image.cfg
run enabled-image EnabledImage P0
finish
exit 0
fi

# LLP 0154: a long text return after the record yields (RetText, one text
# pair at U + 1). The certificate on six profiles: the tree items (U = 5,
# text 6), three adjacent records, a record first with texts between, a
# text last (empty predecessor), one record alone (U = 3) and records of
# three and two fields (U = 7). Every invariant, completion with the
# terminal call, the demand-free completion, a control and witnesses.
run cert-text FlightRecordReturnCertificate pass
tprof() { # label constant-edit
  with "$1" cert-text QDoneFairSpec "$2" "$cinv" 'PROPERTIES Completes QTerminates'
  run "$1" FlightRecordReturnCertificate pass
  with "$1-drained" cert-text QProducerFair "$2" 'PROPERTIES Drained QDrained'
  run "$1-drained" FlightRecordReturnCertificate pass
}
tprof text-cert-main s/^//
tprof text-cert-adjacent 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {101, 202, 301}/'
tprof text-cert-first 's/^  NItems = .*/  NItems = 5/;s/^  Recs = .*/  Recs = {102, 301, 501}/'
tprof text-cert-one 's/^  NItems = .*/  NItems = 3/;s/^  Recs = .*/  Recs = {201}/'
tprof text-cert-single 's/^  NItems = .*/  NItems = 1/;s/^  Recs = .*/  Recs = {101}/'
tprof text-cert-wide 's/^  NItems = .*/  NItems = 2/;s/^  Recs = .*/  Recs = {103, 202}/'
with text-cert-done-unfair cert-text QFairSpec s/^// 'PROPERTIES QTerminates'
run text-cert-done-unfair FlightRecordReturnCertificate QTerminates
for w in NoPendingAtZero NoEagerDone NoLateDone NoWriterWaits NoTextBeside; do
  with text-cert-witness-$w cert-text QFairSpec s/^// "INVARIANT $w"
  run text-cert-witness-$w RecordCertWitness $w
done

# The concrete model: the tree items with the text pair (entry 6, ID 4),
# the writer row (7, ID 3) and C (8), at Want = 3, 2 and 0; a record last;
# two records with a text between (U = 5); an accepting writable with a
# direct text content and writer row; a direct text content; a direct C;
# a generator call. Then the witnesses, completion with controls, and the
# split consumer.
with text-all text DSpec s/^// "$all" "$refs"
run text-all RecordReturnWitness pass
with text-want-two text DSpec 's/^  Want = .*/  Want = 2/' "$all" "$refs"
run text-want-two RecordReturnWitness pass
with text-want-zero text DSpec 's/^  Want = .*/  Want = 0/' "$all" "$refs"
run text-want-zero RecordReturnWitness pass
with text-record-last text DSpec "$last" "$all" "$refs"
run text-record-last RecordReturnWitness pass
with text-two-records text DSpec "$two" "$all" "$refs"
run text-two-records RecordReturnWitness pass
with text-accepting text DSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {6, 7}/' "$all" "$refs"
run text-accepting RecordReturnWitness pass
with text-direct-content text DSpec 's/^  RDirect = .*/  RDirect = {6}/' "$all" "$refs"
run text-direct-content RecordReturnWitness pass
with text-direct-done text DSpec 's/^  RDirect = .*/  RDirect = {8}/' "$all" "$refs"
run text-direct-done RecordReturnWitness pass
with text-gap text DSpec 's/^  Gap = .*/  Gap = 1/' "$all" "$refs"
run text-gap RecordReturnWitness pass
for w in NoPostponedClose NoCReadOpen NoEagerOpen NoCReadAfterClose NoReservedAfterClose \
  NoResolvedDone NoLateDone NoTextBeside NoWriterWaits NoAllDone \
  NoCutAfterPair NoCutBetween; do
  with text-witness-$w text DSpec s/^// "INVARIANT $w"
  run text-witness-$w RecordReturnWitness $w
done
for w in NoHintInReturn NoEmptyHintRet; do
  with text-witness-$w text DSpec "$hints" "INVARIANT $w"
  run text-witness-$w RecordReturnWitness $w
done
with text-fair text DFairSpec s/^// "$live"
run text-fair FlightRecordReturnDemand pass
with text-fair-items text DFairSpec 's/^  Want = .*/  Want = 2/' 'PROPERTIES QMTerminates'
run text-fair-items FlightRecordReturnDemand QMTerminates
with text-fair-no-service text DemandSpec s/^// 'PROPERTIES QRefines QMTerminates'
run text-fair-no-service FlightRecordReturnDemand QMTerminates
with text-fair-zero text ServiceSpec 's/^  Want = .*/  Want = 0/' 'PROPERTIES QMDrained QMProducerFair Completes'
run text-fair-zero FlightRecordReturnDemand pass
with text-split text SplitSpec s/^// 'INVARIANT QMCellIdentity QMDefsReady'
run text-split RecordReturnWitness pass

# LLP 0154 B11: the split certificate and the concrete split model with the
# text return.
with text-split-cert split-cert-text SFullSpec s/^// "$sinv" 'PROPERTIES STerminates'
run text-split-cert FlightRecordReturnSplitCertificate pass
with text-split-cert-drained split-cert-text STransportSpec s/^// 'PROPERTIES SDrained'
run text-split-cert-drained FlightRecordReturnSplitCertificate pass
with text-split-cert-ctl split-cert-text SCallSpec s/^// 'PROPERTIES STerminates'
run text-split-cert-ctl FlightRecordReturnSplitCertificate STerminates
for w in NoTerminalFirst NoCalledUnobserved NoSplitEager NoSplitLate; do
  with text-split-cert-witness-$w split-cert-text SSpec s/^// "INVARIANT $w"
  run text-split-cert-witness-$w SplitCertWitness $w
done
with text-split-refines split-text SplitSpec s/^// "$sall" 'PROPERTY QSRefines'
run text-split-refines FlightRecordReturnSplitDemand pass
with text-split-relation split-text SplitSpec s/^// 'INVARIANT SRel'
run text-split-relation FlightRecordReturnSplitRelation pass
# LLP 0153 B12 with RetText on the split certificate profile.
iprof text-split-ind 's/^  NItems = .*/  NItems = 4/;s/^  Recs = .*/  Recs = {202, 401}/;s/^  RetText = .*/  RetText = TRUE/'
finish
