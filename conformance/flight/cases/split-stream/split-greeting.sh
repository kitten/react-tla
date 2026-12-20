#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightSplitGreeting
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$1.cfg" FlightSplitGreeting "$2" "^Error: Invariant $2 is violated" exit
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
