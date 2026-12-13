#!/bin/sh
# LLP 0157: main, alt and zero profiles and three witnesses of
# FlightRepeatableReaders. Abstract model only. pnpm check runs the fault
# controls (tree/l4/flight-wire/repeatable-readers.mutants.mjs).
# Usage: check-flight-repeatable-readers.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightRepeatableReaders
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightRepeatableReaders.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 4 "" "$label.cfg" FlightRepeatableReaders.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: Invariant $expected is violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

witness() { # label base invariant
  sed -e '/^INVARIANTS/d' -e '/^PROPERTIES/d' "$2.cfg" >"$1.cfg"
  printf 'INVARIANT %s\n' "$3" >>"$1.cfg"
}

run main pass
run alt pass
run zero pass

# Witnesses: a call after the latch reads a surplus cell that another reader
# reserved; two readers share one surplus cell; two readers get different
# sites for one surplus ordinal. These are model scenarios only.
witness witness-NoLateRetainedRead main NoLateRetainedRead; run witness-NoLateRetainedRead NoLateRetainedRead
witness witness-NoSharedSurplus main NoSharedSurplus; run witness-NoSharedSurplus NoSharedSurplus
witness witness-SurplusAlwaysShared main SurplusAlwaysShared; run witness-SurplusAlwaysShared SurplusAlwaysShared
