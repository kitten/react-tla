#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
test "$#" = 1
engine_everystate
mkdir "$1"
reports=$(cd "$1" && pwd)
model=$engine_root/tree/l4/flight-wire/FlightSplitJoint
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 1 "$label.states" "$label.cfg" FlightSplitJoint >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      rg -q 'Model checking completed. No error has been found' "$label.log"
      ;;
    JointService)
      test "$status" != 0
      rg -q '^Error: Temporal property JointService was violated' "$label.log"
      ;;
    *)
      test "$status" != 0
      rg -q "^Error: Invariant $expected is violated" "$label.log"
      ;;
  esac
  printf '%s\n' "$label"
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
}

control() {
  sed "s/CONSTANT Fault = \"none\"/CONSTANT Fault = \"$2\"/" main.cfg >"$1.cfg"
  run "$1" "$3"
}

run main pass
control cross-suffix 'cross suffix' ReplayCut
control main-gates-replay 'main gates replay' ReplayCut
control ignore-replay-setting 'ignore replay setting' ReplayCut
control omit-host-stack 'omit host stack' GrantCut
control replay-gates-host 'replay gates host' GrantCut
control ordinary-waits-for-c 'ordinary waits for C' GrantCut
control partial-item 'partial item' GrantCut
control return-row-completes 'return row completes' GrantCut
control erase-reserved-shape 'erase reserved shape' GrantValue
control close-on-first-eof 'close on first EOF' EndCut
control total-at-debug-eof 'total at debug EOF' EndCut
control total-waits-for-close 'total waits for close' GrantCut
control drop-bit 'drop bit' GrantValue
control strand-ordinary 'strand ordinary' JointService
