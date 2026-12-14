#!/bin/sh
# LLP 0136: main, alt and zero profiles, witnesses and fault controls of
# FlightRejectingXFlush. Abstract model only: no run reaches React, a real
# writable or a client, and no trace is claimed concretely reachable.
# Usage: pnpm flight rejecting-x-flush -- <new report dir>
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightRejectingXFlush
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  check_flight_model "$1" FlightRejectingXFlush "$2" "^Error: Invariant $2 is violated"
}

only() { # label base fault property
  sed -e "s/Fault = \"none\"/Fault = \"$3\"/" -e '/^INVARIANTS/d' "$2.cfg" >"$1.cfg"
  printf 'INVARIANT %s\n' "$4" >>"$1.cfg"
}

run main pass
run alt pass
run zero pass

# Witnesses: with an item owed at E, a reader can see the rejection at an
# item ordinal and then a late item.
only witness-NoEarlyRejection main none NoEarlyRejection
run witness-NoEarlyRejection NoEarlyRejection
only witness-NoItemAfterRejection main none NoItemAfterRejection
run witness-NoItemAfterRejection NoItemAfterRejection

for spec in dropresidue:main:WireShape errfirst:main:OwedMatchesClient \
  closedguard:main:Storage fastadvance:main:ObservationLaw \
  stalew:alt:PreservedWithoutOwed; do
  IFS=: read -r fault base property <<EOS
$spec
EOS
  only "fault-$fault" "$base" "$fault" "$property"
  run "fault-$fault" "$property"
done
