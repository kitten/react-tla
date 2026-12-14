#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
mkdir "$engine_out"
reports=$(cd "$engine_out" && pwd)
root=$flight_root
module=FlightTransportEnvelope
model=$root/tree/l4/flight-transport-envelope/$module
cp "$model.tla" "$reports/"
cd "$reports"

run() {
  flight_expect_profile "$1" "$2" "$module" "$3" "$3"
  printf '%s\n' "$1"
  flight_print_profile "$1" ^Error:
}

run envelope "$model.cfg" pass

check() {
  {
    sed -e '/^INVARIANTS /d' -e '/^PROPERTIES /d' \
      -e "s/Fault = \"none\"/Fault = \"$2\"/" "$model.cfg"
    printf '%s\n' "$3"
  } >"$1.cfg"
  run "$1" "$1.cfg" "$4"
}

witness() {
  check "$1" none "INVARIANT $2" "Invariant $2 is violated"
}

witness empty-prefix NoFullPayloadEmpty
witness one-unit-prefix NoFullPayloadOne
witness two-unit-prefix NoFullPayloadTwo
witness pending-demand NoPendingAtInterruption
witness absent-ordinary NoAbsentOrdinary
witness certified-drain NoCertifiedDrain
witness certified-error NoCertifiedError

check wrong-item 'wrong item' 'INVARIANT StreamCertificate' 'Invariant StreamCertificate is violated'
check payload-is-done 'payload is done' 'INVARIANT StreamCertificate' 'Invariant StreamCertificate is violated'
check skip-grant 'skip grant' 'INVARIANT OrdinaryCertificate' 'Invariant OrdinaryCertificate is violated'
check unfair-stream-service 'unfair stream service' 'PROPERTY PostEndStreamService' \
  'Temporal propert(ies were|y PostEndStreamService was) violated'

module=FlightTransportPair
model=$root/tree/l4/flight-transport-envelope/$module
cp "$model.tla" "$reports/"
run pair "$model.cfg" pass
witness unpaid-unequal-cuts NoUnpaidUnequalCuts
witness completed-disagreement NoCompletedDisagreement
witness completed-short-program NoCompletedShortProgram
witness completed-drain NoCompletedDrain
witness completed-unequal-cuts NoCompletedUnequalCuts
witness unpaid-pending NoPendingPair
