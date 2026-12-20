#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
module=FlightObjectError
model=$engine_root/tree/l4/flight-object-error/$module
cd "$reports"
cp "$model.tla" .
engine_log_profile main "$model.cfg" "$module"
rg 'No error has been found|states generated' main.log

reject() {
  {
    sed -e '/^INVARIANTS /d' -e "s/Fault = \"none\"/Fault = \"$2\"/" "$model.cfg"
    printf 'INVARIANT %s\n' "$3"
  } >"$1.cfg"
  if engine_log_profile "$1" "$1.cfg" "$module"; then
    cat "$1.log"
    exit 1
  fi
  printf '%s\n' "$1"
  if ! rg "Invariant $3 is violated" "$1.log"; then
    cat "$1.log"
    exit 1
  fi
}

reject pending-rejection-cut none NoPendingRejectionCut
reject queued-error-cut none NoQueuedErrorCut
reject replace-stored-error 'replace stored error at EOF' StoredError
reject repeat-before-eof 'repeat before EOF' ReadHistory
reject done-on-repeat 'done on repeat' ReadHistory
reject omit-first-rejection 'omit first rejection' ReadHistory
