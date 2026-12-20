#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
. "$flight_root/scripts/model/controls/model-engine.sh"
test "$#" = 1
engine_everystate
mkdir "$1"
reports=$(cd "$1" && pwd)
model=$engine_root/tree/l4/flight-wire/FlightSplitJoint
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cd "$reports"

run() {
  pattern="^Error: Invariant $2 is violated"
  if [ "$2" = JointService ]; then
    pattern='^Error: Temporal property JointService was violated'
  fi
  engine_profile "$1" "$1.cfg" FlightSplitJoint "$2" "$pattern" exit
  printf '%s\n' "$1"
  flight_print_profile "$1"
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
