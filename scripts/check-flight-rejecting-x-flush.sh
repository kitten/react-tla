#!/bin/sh
# LLP 0136: main, alt and zero profiles, witnesses and fault controls of
# FlightRejectingXFlush. Abstract model only: no run reaches React, a real
# writable or a client, and no trace is claimed concretely reachable.
# Usage: check-flight-rejecting-x-flush.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightRejectingXFlush
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightRejectingXFlush.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 4 "" "$label.cfg" FlightRejectingXFlush.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: Invariant $expected is violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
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
