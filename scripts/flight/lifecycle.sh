#!/bin/sh
# Standalone abstract check. No React bundles or transport harnesses.
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-lifecycle/FlightLifecycle
cp "$model.tla" "$reports/"
cd "$reports"

run() {
  status=0
  engine_tlc 1 "$1.states" "$2" FlightLifecycle >"$1.log" 2>&1 || status=$?
  if [ "$3" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$1.log"
  else
    test "$status" != 0
    rg -q "$3" "$1.log"
  fi
  rg '(^Error:|states generated|No error has been found)' "$1.log"
}

run main "$model.cfg" pass
run alt "$model.alt.cfg" pass

control() {
  {
    sed -e '/^INVARIANTS /d' -e '/^PROPERTIES /d' \
      -e "s/Fault = \"none\"/Fault = \"$2\"/" "$model.cfg"
    printf '%s\n' "$3"
  } >"$1.cfg"
  run "$1" "$1.cfg" "$4"
}

control foreign foreign 'INVARIANT Owned' 'Invariant Owned is violated'
control lifo lifo 'INVARIANT Delivered' 'Invariant Delivered is violated'
control early-close 'early close' 'INVARIANT Delivered' 'Invariant Delivered is violated'
control drain-discard 'drain discard' 'PROPERTY DiscardFreezes' 'Action property DiscardFreezes is violated'
control unserved unserved 'PROPERTY PostCloseService' 'Temporal propert(ies were|y PostCloseService was) violated'
control end-applies 'end applies' 'PROPERTY CloseIsSilent' 'Action property CloseIsSilent is violated'
control error-as-done 'error as done' 'INVARIANT Observed' 'Invariant Observed is violated'
