#!/bin/sh
# LLP 0134: main, alt and zero profiles, witnesses, the Q64 control and
# fault controls of FlightWordCertificate. Usage: check-flight-word-certificate.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightWordCertificate
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightWordCertificate.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  node "$cli" -workers 4 -config "$label.cfg" FlightWordCertificate.tla >"$label.log" 2>&1 || status=$?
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
    NoEofGrant|EventuallyCompletes) printf 'PROPERTY %s\n' "$4" >>"$1.cfg" ;;
    *) printf 'INVARIANT %s\n' "$4" >>"$1.cfg" ;;
  esac
  if [ "$#" = 5 ]; then sed -i.bak "$5" "$1.cfg"; rm -f "$1.cfg.bak"; fi
}

run main pass
run alt pass
run zero pass

# Witnesses: a late symbol writer, a moved first materialization and a call
# before the terminal are reachable. These are model scenarios only.
only witness-SymbolBeforeRead alt none SymbolBeforeRead; run witness-SymbolBeforeRead SymbolBeforeRead
only witness-NoEarlyCall alt none NoEarlyCall; run witness-NoEarlyCall NoEarlyCall
only witness-MaterializerFixed main none MaterializerFixed; run witness-MaterializerFixed MaterializerFixed

# Q64: the pinned rejection frontier with one surplus call is the single
# allowed failure. The B11 paper rule is a control, not a repair.
only q64-pinned alt none CompletedAgrees 's/CallsA = 2/CallsA = 3/'
run q64-pinned CompletedAgrees
grep -q 'A |-> <<<<"item", 1>>, <<"rej", 0>>, <<"rej", 0>>>>' q64-pinned.log
only b11-defense alt none CompletedAgrees 's/CallsA = 2/CallsA = 3/;s/Pinned = TRUE/Pinned = FALSE/'
run b11-defense pass

for spec in resymbol:alt:ReservationConserved collide:alt:FramingAdmitted \
  defafter:alt:EmptySuccessor latetext:alt:InstallBeforeRead early:alt:GrantSound \
  eofgrant:alt:NoEofGrant termearly:alt:TerminalOwned nolate:alt:EventuallyCompletes \
  copy:main:CompletedAgrees; do
  IFS=: read -r fault base property <<EOS
$spec
EOS
  only "fault-$fault" "$base" "$fault" "$property"
  run "fault-$fault" "$property"
done

expected_failures=1
actual=$(grep -l 'CompletedAgrees is violated' q64-pinned.log | wc -l | tr -d ' ')
test "$actual" = "$expected_failures"
printf 'Q64 allowed failures: %s\n' "$actual"
