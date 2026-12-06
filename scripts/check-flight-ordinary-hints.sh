#!/bin/sh
# LLP 0142: main, alt and zero profiles of FlightOrdinaryHints under
# FairSpec, a free-writable profile, reachability witnesses and premise
# controls. Regressions at fixed sizes, not the proof.
# Usage: check-flight-ordinary-hints.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$dir/FlightOrdinaryHints.tla" "$reports/"
cp "$dir/FlightOrdinaryHints.cfg" "$reports/main.cfg"
cp "$dir/FlightOrdinaryHints.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightOrdinaryHints.zero.cfg" "$reports/zero.cfg"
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
