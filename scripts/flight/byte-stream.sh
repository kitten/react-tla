#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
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
  flight_expect_profile "$1" "$2" FlightByteStream "$3" "(Invariant|Action property) $3 is violated"
  flight_print_profile "$1"
}

run main "$model.cfg" pass
run alt "$model.alt.cfg" pass
sed -e 's/Fault = "none"/Fault = "drop partial"/' -e '/^PROPERTY /d' "$model.cfg" >drop-partial.cfg
run drop-partial drop-partial.cfg BytePrefix
sed -e 's/Fault = "none"/Fault = "preserve boundary"/' -e '/^INVARIANT /d' "$model.alt.cfg" >preserve-boundary.cfg
run preserve-boundary preserve-boundary.cfg QueueFill
