#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/scripts/model/controls/model-engine.sh"
engine_everystate
model=$engine_root/tree/l4/flight-wire/FlightEmptyItemDemand
reports=$(mktemp -d)
trap 'rm -rf "$reports"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
cd "$reports"

run() {
  label=$1 workers=$2 cfg=$3
  engine_coverage "$workers" "$cfg" "$model.tla" >"$label.log" 2>&1 || { cat "$label.log"; return 1; }
  printf '%s\n' "$label"
  cat "$label.log"
  rg -q 'No error has been found' "$label.log"
  rg -q '0 states left on queue' "$label.log"
}

for items in 1 2; do
  sed "s/Items = 2/Items = $items/" "$model.cfg" > safety.cfg
  sed "s/Items = 2/Items = $items/" "$model.alt.cfg" > fair.cfg
  run "safety-$items" auto safety.cfg
  run "fair-$items" 1 fair.cfg
done
