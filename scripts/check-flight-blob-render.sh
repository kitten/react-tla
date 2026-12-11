#!/bin/sh
# Usage: $0 <lock-matched offline worktree> <new report directory>
set -eu
test "$#" = 2
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
artifacts=$(CDPATH= cd -- "$1" && pwd)
cmp "$root/pnpm-lock.yaml" "$artifacts/pnpm-lock.yaml"
engine=$artifacts/node_modules/.bin/everystate
case $("$engine" -h 2>&1 | sed -n '1p') in
  'everystate 0.4.7 '*) ;;
  *) exit 2 ;;
esac
mkdir "$2"
report=$(CDPATH= cd -- "$2" && pwd)
cd "$root/tree/l4/flight-wire"

check() {
  name=$1 family=$2 size=$3 fault=$4
  sed -e "s/\"outcome\"/\"$family\"/" -e "s/Size = 1/Size = $size/" \
    -e "s/\"off\"/\"$fault\"/" FlightBlobRender.cfg >"$report/$name.cfg"
  shift 4
  if [ "$#" -gt 0 ]; then
    status=0
    "$engine" -workers 4 -config "$report/$name.cfg" FlightBlobRender >"$report/$name.log" 2>&1 || status=$?
    test "$status" = 12
    rg "Invariant $1 is violated" "$report/$name.log"
  else
    "$engine" -workers 4 -config "$report/$name.cfg" FlightBlobRender >"$report/$name.log" 2>&1
    rg -q 'Model checking completed. No error has been found' "$report/$name.log"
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
