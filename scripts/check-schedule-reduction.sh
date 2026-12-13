#!/bin/sh
set -eu
. "$(dirname -- "$0")/model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
mkdir "$2"
cp "$root"/tree/l4/schedule-reduction/ScheduleReductionContract.* "$2/"
cp "$root"/tree/l4/schedule-reduction/manual-configs/ScheduleReductionContract.zero.cfg "$2/"
cp "$0" "$2/check-schedule-reduction.sh"
cd "$2"
module=ScheduleReductionContract

run() {
  label=$1 cfg=$2 expected=$3 status=0
  engine_tlc 1 "$label.states" "$cfg" "$module" >"$label.log" 2>&1 || status=$?
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "$expected" "$label.log"
  fi
  rg '(^Error:|states generated|No error has been found)' "$label.log"
}

run main "$module.cfg" pass
run alt "$module.alt.cfg" pass
run zero "$module.zero.cfg" pass

mutant() {
  sed -e "s/Fault = \"none\"/Fault = \"$1\"/" -e "s/^INVARIANTS .*/INVARIANT $2/" \
    -e '/^PROPERTY /d' "$module.cfg" >"$1.cfg"
  run "$1" "$1.cfg" "Invariant $2 is violated"
}

mutant gate LocalDiamond
mutant history LocalDiamond
mutant wrong CertifiedCommits
sed 's/^INVARIANT CertifiedCommits$/INVARIANT LocalDiamond/' wrong.cfg >wrong-local.cfg
run wrong-local wrong-local.cfg pass
sed 's/Fault = "none"/Fault = "stall"/' "$module.cfg" >stall.cfg
test "$(rg '^PROPERT(Y|IES) ' stall.cfg)" = 'PROPERTY FixtureDrains'
run stall stall.cfg '^Error: Temporal propert(ies were|y FixtureDrains was) violated\.$'
