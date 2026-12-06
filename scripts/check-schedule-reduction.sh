#!/bin/sh
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
mkdir "$2"
cp "$root"/tree/l4/schedule-reduction/ScheduleReductionContract.* "$2/"
cp "$root"/scripts/ScheduleReductionContract.zero.cfg "$2/"
cp "$0" "$2/check-schedule-reduction.sh"
cd "$2"
module=ScheduleReductionContract

run() {
  label=$1 cfg=$2 expected=$3 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" -config "$cfg" "$module" >"$label.log" 2>&1 || status=$?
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
run stall stall.cfg '^Error: Temporal properties were violated\.$'
