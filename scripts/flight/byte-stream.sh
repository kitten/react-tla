#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightByteStream
cp "$model.tla" "$reports/"
cd "$reports"

run() {
  status=0
  engine_tlc 1 "$1.states" "$2" FlightByteStream >"$1.log" 2>&1 || status=$?
  case $3 in
    pass)
      test "$status" = 0
      rg -q 'Model checking completed. No error has been found' "$1.log" ;;
    *)
      test "$status" != 0
      rg -q "(Invariant|Action property) $3 is violated" "$1.log" ;;
  esac
  rg '(^Error:.*violated|states generated|No error has been found)' "$1.log"
}

run main "$model.cfg" pass
run alt "$model.alt.cfg" pass
sed -e 's/Fault = "none"/Fault = "drop partial"/' -e '/^PROPERTY /d' "$model.cfg" >drop-partial.cfg
run drop-partial drop-partial.cfg BytePrefix
sed -e 's/Fault = "none"/Fault = "preserve boundary"/' -e '/^INVARIANT /d' "$model.alt.cfg" >preserve-boundary.cfg
run preserve-boundary preserve-boundary.cfg QueueFill
