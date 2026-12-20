#!/bin/sh
# Usage: $0 <lock-matched offline worktree> <new report directory>
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
test "$#" = 2
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_render_setup "$1" "$2" ''

check() {
  name=$1 family=$2 size=$3 fault=$4
  sed -e "s/\"outcome\"/\"$family\"/" -e "s/Size = 1/Size = $size/" \
    -e "s/\"off\"/\"$fault\"/" FlightBlobRender.cfg >"$report/$name.cfg"
  shift 4
  if [ "$#" -gt 0 ]; then
    flight_render_violation '' "$report/$name.log" "$1" -workers 4 -config "$report/$name.cfg" FlightBlobRender
  else
    flight_render_pass "$name" FlightBlobRender
    rg '^([0-9]+ states generated, .*distinct states found, 0 states left on queue|The depth of the complete state graph)' "$report/$name.log"
  fi
}
for family in outcome root; do
  for size in 1 2; do
    check "$family-$size" "$family" "$size" off
  done
  check "$family-mixed" "$family" 1 exclude-mixed ExcludeMixed
done
check early-blob outcome 1 early-blob HolderReadiness
check early-result root 1 early-result HolderReadiness
check replace outcome 1 replace RetainedRoutes
check lose-wake outcome 1 lose-wake DeliveryAndTree
