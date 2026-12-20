#!/bin/sh
# Standalone everystate runs. No other Flight harness or model is loaded.
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightDebugSideband
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$2" FlightDebugSideband "$3" "Invariant $3 is violated"
  flight_print_profile "$1"
}

run main main.cfg pass
run alt alt.cfg pass
run zero zero.cfg pass

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" main.cfg >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

mutant early-close 'one end' EndpointClose
mutant skip-dependency 'skip dependency' Publication
mutant couple-publication 'couple publication' Independent
mutant require-unwired-side 'require side' Independent
mutant production-listens 'production listens' EndpointClose

mutant skip-diagnostic 'skip diagnostic' Publication
mutant couple-value 'couple value' Independent
mutant replay-muted 'replay muted' Publication

witness() {
  sed -e "s/^INVARIANTS .*/INVARIANT $2/" main.cfg >"$1.cfg"
  run "$1" "$1.cfg" "$2"
}

witness value-first NoValueFirst
witness diagnostic-first NoNoticeFirst
witness muted-completion NoMutedCompletion
