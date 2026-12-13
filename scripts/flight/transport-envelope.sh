#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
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
  status=0
  engine_tlc 1 "$1.states" "$2" "$module" >"$1.log" 2>&1 || status=$?
  if [ "$3" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$1.log"
  else
    test "$status" != 0
    rg -q "$3" "$1.log"
  fi
  printf '%s\n' "$1"
  rg '(^Error:|states generated|No error has been found)' "$1.log"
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
