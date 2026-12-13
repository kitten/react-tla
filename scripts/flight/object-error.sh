#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
mkdir "$engine_out"
reports=$(cd "$engine_out" && pwd)
module=FlightObjectError
model=$engine_root/tree/l4/flight-object-error/$module
cd "$reports"
cp "$model.tla" .
engine_tlc 1 main.states "$model.cfg" "$module" >main.log 2>&1
rg 'No error has been found|states generated' main.log

reject() {
  {
    sed -e '/^INVARIANTS /d' -e "s/Fault = \"none\"/Fault = \"$2\"/" "$model.cfg"
    printf 'INVARIANT %s\n' "$3"
  } >"$1.cfg"
  if engine_tlc 1 "$1.states" "$1.cfg" "$module" >"$1.log" 2>&1; then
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
