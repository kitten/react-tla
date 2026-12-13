#!/bin/sh
# LLP 0156: main, alt and zero profiles and two witnesses of
# FlightMultiHandle. Abstract model only. pnpm check runs the fault controls
# (tree/l4/flight-wire/multi-handle.mutants.mjs).
# Usage: check-flight-multi-handle.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightMultiHandle
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightMultiHandle.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 4 "" "$label.cfg" FlightMultiHandle.tla >"$label.log" 2>&1 || status=$?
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

# Witnesses: a row of another handle between two rows of one handle, and a
# surplus call that reserves a slot before C. These are model scenarios only.
witness witness-NoInterleave main NoInterleave; run witness-NoInterleave NoInterleave
witness witness-NoReservedSurplus main NoReservedSurplus; run witness-NoReservedSurplus NoReservedSurplus
