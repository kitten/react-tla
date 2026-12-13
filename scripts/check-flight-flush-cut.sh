#!/bin/sh
# LLP 0135: main, alt, zero and debug profiles, witnesses, premise controls and
# fault controls of FlightFlushCut. Abstract model only: no run reaches a
# real writable and no trace is claimed concretely reachable.
# Usage: check-flight-flush-cut.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightFlushCut
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightFlushCut.zero.cfg" "$reports/zero.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightFlushCut.debug.cfg" "$reports/debug.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 4 "" "$label.cfg" FlightFlushCut.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: (Invariant|Action property|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

only() { # label base fault property [sed]
  sed -e "s/Fault = \"none\"/Fault = \"$3\"/" -e '/^INVARIANTS/d' -e '/^PROPERTIES/d' "$2.cfg" >"$1.cfg"
  case $4 in
    EventuallyClosed) printf 'PROPERTY %s\n' "$4" >>"$1.cfg" ;;
    *) printf 'INVARIANT %s\n' "$4" >>"$1.cfg" ;;
  esac
  if [ "$#" = 5 ]; then sed -i.bak "$5" "$1.cfg"; rm -f "$1.cfg.bak"; fi
}

run main pass
run alt pass
run zero pass
# Ledger, debug single and debug pair rows with a free host result.
run debug pass

# Witnesses: an earlier import, hint or debug row can follow a later loop's
# row, because each later loop still writes one entry after a stop.
only witness-ImportFirst main none ImportFirst 's/NImp = 1/NImp = 2/'
run witness-ImportFirst ImportFirst
only witness-HintFirst main none HintFirst 's/NHint = 1/NHint = 2/'
run witness-HintFirst HintFirst
only witness-DebugFirst main none DebugFirst 's/NDbg = 0/NDbg = 2/; s/NLed = 2/NLed = 0/'
run witness-DebugFirst DebugFirst
only witness-DebugFirst-pair debug none DebugFirst
run witness-DebugFirst-pair DebugFirst

# Premises. Regular before error needs an accepting writable or a local role
# premise. A host that drops a false write, or emits drain inside the write,
# breaks completion.
only premise-accepting main none ErrorAfterRegular
run premise-accepting ErrorAfterRegular
only premise-dropfalse main dropfalse CloseComplete
run premise-dropfalse CloseComplete
only premise-syncdrain main syncdrain EventuallyClosed
run premise-syncdrain EventuallyClosed
# ProdDone is stronger than the source close test, which counts no hint or
# ledger rows. With only the counted queues, close can precede them.
only premise-uncounted main uncounted CloseComplete
run premise-uncounted CloseComplete

for spec in nonsticky:main:FlushRefines directfirst:main:QueueFifo \
  noincr:main:QueueFifo splitpair:main:PairAdjacent \
  ledgerbreak:main:LedgerFirst nofinal:main:CloseComplete \
  errfirst:alt:ErrorAfterRegular; do
  IFS=: read -r fault base property <<EOS
$spec
EOS
  only "fault-$fault" "$base" "$fault" "$property"
  run "fault-$fault" "$property"
done

# Debug pairs and the ledger to debug edge, with free host results.
only fault-splitpair-debug debug splitpair PairAdjacent 's/NPair = 1/NPair = 0/'
run fault-splitpair-debug PairAdjacent
only fault-ledgerbreak-debug debug ledgerbreak LedgerFirst \
  's/NLed = 1/NLed = 2/; s/NReg = 1/NReg = 0/; s/NPair = 1/NPair = 0/; s/NErr = 1/NErr = 0/'
run fault-ledgerbreak-debug LedgerFirst
