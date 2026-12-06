#!/bin/sh
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightCapturePressure
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightCapturePressure.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" -config "$label.cfg" FlightCapturePressure >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      rg -q 'Model checking completed. No error has been found' "$label.log" ;;
    temporal)
      test "$status" != 0
      rg -q '^Error: Temporal properties were violated' "$label.log" ;;
    *)
      test "$status" != 0
      rg -q "^Error: Invariant $expected is violated" "$label.log" ;;
  esac
  printf '%s: ' "$label"
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

run main pass
run alt pass
run zero pass

# Witnesses: each scenario is reachable in the alternate model.
for w in NoResumedLedgerStop NoCloseOnlyDrain NoPartialView NoNoopDrain NoLedgerOvertake; do
  sed -e "s/^INVARIANTS .*/INVARIANT $w/" -e '/^PROPERTIES/d' alt.cfg >"witness-$w.cfg"
  run "witness-$w" "$w"
done

fault() {
  sed "s/Fault = \"none\"/Fault = \"$1\"/" "$2.cfg" >"$1-$2.cfg"
}

# preserved invariants, preserved properties, rejected property
control() {
  fault "$1" alt
  if [ -n "$2" ]; then
    sed -e "s/^INVARIANTS .*/INVARIANTS $2/" -e "s/^PROPERTIES .*/PROPERTIES $3/" "$1-alt.cfg" >"$1-preserved.cfg"
    run "$1-preserved" pass
  fi
  if [ "$4" = EventualClose ]; then
    sed -e '/^INVARIANTS/d' -e "s/^PROPERTIES .*/PROPERTY $4/" "$1-alt.cfg" >"$1-rejected.cfg"
    run "$1-rejected" temporal
  else
    sed -e "s/^INVARIANTS .*/INVARIANT $4/" -e '/^PROPERTIES/d' "$1-alt.cfg" >"$1-rejected.cfg"
    run "$1-rejected" "$4"
  fi
}

control bypass 'DebtExact NoDuplicateOrLoss CloseComplete' 'NoPostClose EventualClose' LedgerFirst
control nonsticky 'LedgerFirst DebtExact NoDuplicateOrLoss CloseComplete' 'NoPostClose EventualClose' StopAfterFalse
control debt 'LedgerFirst NoDuplicateOrLoss StopAfterFalse' NoPostClose CloseComplete
control nodrain 'LedgerFirst DebtExact NoDuplicateOrLoss StopAfterFalse CloseComplete' NoPostClose EventualClose
# A retained handed row can be rewritten without bound, so only the rejection runs.
control keephanded '' '' NoDuplicateOrLoss

# The primary profile also reaches a ledger stop.
fault bypass main
sed -e 's/^INVARIANTS .*/INVARIANT LedgerFirst/' -e '/^PROPERTIES/d' bypass-main.cfg >bypass-main-rejected.cfg
run bypass-main-rejected LedgerFirst
