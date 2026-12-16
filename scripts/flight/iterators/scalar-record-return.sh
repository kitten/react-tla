#!/bin/sh
# Bounded scalar ref-writer safety and a terminal-allocation witness.
# Usage: pnpm flight scalar-record-return -- <new report dir> [everystate|tla-ts]
set -eu
flight_helpers=$(dirname -- "$0")/../shared
. "$flight_helpers/worker.sh"
test "$#" -ge 1 && test "$#" -le 2
root=$flight_root
case ${2:-everystate} in
  everystate)
    . "$root/scripts/model/model-engine.sh"
    engine_everystate
    set -- "$1" "$engine_bin" ;;
  tla-ts)
    pkg=$root/node_modules/tla-ts
    test "$(node -p 'require(process.argv[1]).version' "$pkg/package.json")" = 0.0.20
    set -- "$1" node "$pkg/dist/cli.js" ;;
  *) exit 2 ;;
esac
mkdir "$1"
cd "$1"
shift
model=FlightSurplusScalarRecordReturn
dir=$root/tree/l4/flight-wire
for module in "$model" FlightSurplusRecordRelation FlightSurplusClient FlightSurplusNext \
  FlightRecordReturnSplitRelation FlightRecordReturnSplitDemand FlightRecordReturnSplitCertificate \
  FlightRecordReturnDemand FlightRecordReturnCertificate FlightSurplusEntryRows FlightItemLayout \
  FlightYieldCertificate FlightYieldJobs FlightIteratorHintsFlush FlightOrdinaryHints; do
  cp "$dir/$module.tla" .
done
cp "$root/tree/l4/flight-wire/manual-configs/$model.cfg" .
"$@" -workers 1 -config "$model.cfg" "$model.tla" >safety.log 2>&1
grep -F 'No error has been found' safety.log

cat >ScalarWriterWitness.tla <<'TLA'
---- MODULE ScalarWriterWitness ----
EXTENDS FlightSurplusScalarRecordReturn
NoWriterObject == qwobj = 0
====
TLA
sed 's/^INVARIANTS .*/INVARIANT NoWriterObject/; /^PROPERTY /d' "$model.cfg" >witness.cfg
if "$@" -workers 1 -config witness.cfg ScalarWriterWitness.tla >witness.log 2>&1; then
  echo 'Expected a reachable writer object' >&2
  exit 1
fi
grep -F 'Invariant NoWriterObject is violated' witness.log
