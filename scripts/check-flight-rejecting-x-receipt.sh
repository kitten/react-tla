#!/bin/sh
# LLP 0140: main, alt and zero profiles of FlightRejectingXReceipt under
# FairSpec, the final-item exception under ExceptionSpec and a no-service
# control. Regressions at fixed sizes, not the proof and not a Q60 bound.
# Usage: check-flight-rejecting-x-receipt.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightRejectingXFlush.tla" "$dir/FlightRejectingXReceipt.tla" "$reports/"
cp "$dir/FlightRejectingXReceipt.cfg" "$reports/main.cfg"
cp "$dir/FlightRejectingXReceipt.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightRejectingXReceipt.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 4 "" "$label.cfg" FlightRejectingXReceipt.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: Temporal property $expected was violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

with() { # label base spec checks...
  label=$1 base=$2 spec=$3
  shift 3
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e '/^INVARIANT/d' -e '/^PROPERTIES/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

run main pass
run alt pass
run zero pass

# Without fair dispatch of a final owed item, the rest is still received
# and every issued site settles. Complete receipt then fails with an owed
# item, and holds with an accepting writable, which owes none.
with exception-main main ExceptionSpec 'INVARIANT CompleteSettles' \
  'PROPERTIES Measure ReceiptToFinal IssuedSettle'
run exception-main pass
with exception-complete main ExceptionSpec 'PROPERTY CompleteReceipt'
run exception-complete CompleteReceipt
with exception-alt alt ExceptionSpec 'PROPERTY CompleteReceipt'
run exception-alt pass

# No service: with no fairness, a reserved cell can stay pending.
with noservice main Spec 'PROPERTY IssuedSettle'
run noservice IssuedSettle
