#!/bin/sh
# LLP 0157: main, alt and zero profiles and three witnesses of
# FlightRepeatableReaders. Abstract model only. pnpm check runs the fault
# controls (tree/l4/flight-wire/repeatable-readers.mutants.mjs).
# Usage: pnpm flight repeatable-readers -- <new report dir>
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightRepeatableReaders
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  check_flight_model "$1" FlightRepeatableReaders "$2" "^Error: Invariant $2 is violated"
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
