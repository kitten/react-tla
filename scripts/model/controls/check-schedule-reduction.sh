#!/bin/sh
set -eu
. "$(dirname -- "$0")/model-engine.sh"
engine_report_directory "$@"
root=$(CDPATH= cd -- "$(dirname -- "$0")/../../.." && pwd)
cp "$root"/tree/l4/schedule-reduction/ScheduleReductionContract.* "$engine_out/"
cp "$root"/tree/l4/schedule-reduction/manual-configs/ScheduleReductionContract.zero.cfg "$engine_out/"
cp "$0" "$engine_out/check-schedule-reduction.sh"
cd "$engine_out"
module=ScheduleReductionContract

run() {
  engine_expect "$1" "$2" "$3" "$module"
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
run stall stall.cfg '^Error: Temporal property FixtureDrains was violated\.$'
