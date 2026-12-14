#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightSplitGreeting
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  flight_expect_profile "$1" "$1.cfg" FlightSplitGreeting "$2" "^Error: Invariant $2 is violated" exit
  flight_print_profile "$1"
}

control() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" alt.cfg >"$1.cfg"
  run "$1" "$3"
}

run main pass
run alt pass
run zero pass
control cross-suffix 'cross suffix' SameEndpointSuffix
control early-close 'early close' CloseCut
control skip-tail 'skip tail' Observation
control replay-gates-read 'replay gates read' Observation
control main-gates-log 'main gates log' ReplayCut
control debug-first none NoDebugFirst
control main-first none NoMainFirst
control late-read none NoLateRead
control console-before-tail none NoConsoleBeforeTail
