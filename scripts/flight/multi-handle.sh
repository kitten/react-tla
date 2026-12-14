#!/bin/sh
# LLP 0156: main, alt and zero profiles and two witnesses of
# FlightMultiHandle. Abstract model only. pnpm check runs the fault controls
# (tree/l4/flight-wire/multi-handle.mutants.mjs).
# Usage: pnpm flight multi-handle -- <new report dir>
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightMultiHandle
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  check_flight_model "$1" FlightMultiHandle "$2" "^Error: Invariant $2 is violated"
}

witness() { # label base invariant
  sed -e '/^INVARIANTS/d' -e '/^PROPERTIES/d' "$2.cfg" >"$1.cfg"
  printf 'INVARIANT %s\n' "$3" >>"$1.cfg"
}

run main pass
run alt pass
run zero pass

# Witnesses: a row of another handle between two rows of one handle, and a
# surplus call that reserves a slot before C. These are model scenarios only.
witness witness-NoInterleave main NoInterleave; run witness-NoInterleave NoInterleave
witness witness-NoReservedSurplus main NoReservedSurplus; run witness-NoReservedSurplus NoReservedSurplus
