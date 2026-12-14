#!/bin/sh
# Abstract service only. Does not load React or a transport harness.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
root=$flight_root
model=$root/tree/l4/flight-wire/FlightIteratorService
flight_stage_profiles "$model" "$2"
cd "$2"
engine_sha256 > tlc.sha256

run() {
  flight_expect_profile "$1" "$1.cfg" FlightIteratorService "$2" "$2" drained
  flight_print_profile "$1" ^Error:
}

mutant() {
  sed "s/Fault = \"none\"/Fault = \"$3\"/" "$2.cfg" >"$1.cfg"
  run "$1" "$4"
}

run main pass
run alt pass
run zero pass
mutant receipt-grant main 'receipt grant' 'Invariant Grants is violated'
mutant extra-steals-return main 'extra steals return' 'Invariant Settlements is violated'
mutant skip-hole main 'skip hole' 'Invariant ObservedPrefix is violated'
mutant fixed-return alt 'fixed return' 'Invariant Settlements is violated'

# Check EOF independently of grant safety, so the control reaches the step check.
sed -e 's/Fault = "none"/Fault = "end grants"/' \
  -e '/^INVARIANTS /d' -e 's/^PROPERTIES .*/PROPERTY EndIsSilent/' main.cfg >end-grants.cfg
run end-grants 'Action property EndIsSilent is violated'

# Remove only the service premise, keeping delivery and demand conditional.
mkdir unfair
sed 's/ \/\\ WF_vars(Service)//' FlightIteratorService.tla >unfair/FlightIteratorService.tla
sed 's/^PROPERTIES .*/PROPERTY OwedService/' main.cfg >unfair/unfair.cfg
(cd unfair && run unfair 'Temporal property OwedService was violated')
