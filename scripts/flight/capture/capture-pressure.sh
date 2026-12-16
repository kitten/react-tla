#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../shared
. "$flight_helpers/worker.sh"
. "$flight_root/scripts/flight/shared/model-check.sh"
flight_jar_reports "$@"
models=$root/tree/l4/flight-wire
model=$models/FlightCapturePressure
module=${model##*/}
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  pattern="^Error: Invariant $2 is violated"
  if [ "$2" = temporal ]; then
    pattern='^Error: Temporal propert(ies were|y EventualClose was) violated'
  fi
  engine_profile "$1" "$1.cfg" "$module" "$2" "$pattern" exit
  printf '%s: ' "$1"
  flight_print_profile "$1" | tr '\n' ' '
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

# Exact root-stop witnesses, separate from the abstract staging witness set.
module=FlightCaptureRootPressure
cp "$models/$module.tla" "$models/FlightCaptureFamily.tla" .
for w in NoRetainedResults NoDetachedRetry; do
  sed "s/^INVARIANTS .*/INVARIANT $w/" "$models/$module.cfg" >"witness-$w.cfg"
  run "witness-$w" "$w"
done
