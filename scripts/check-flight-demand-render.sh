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
  *) echo 'expected everystate 0.4.7' >&2; exit 2 ;;
esac
mkdir "$2"
report=$(CDPATH= cd -- "$2" && pwd)
cd "$root/tree/l4/flight-wire"
for profile in zero mixed hint; do
  sed "s/\"mixed\"/\"$profile\"/" FlightDemandRender.cfg >"$report/$profile.cfg"
  "$engine" -workers 4 -coverage 1 -config "$report/$profile.cfg" FlightDemandRender >"$report/$profile.log" 2>&1
  rg -q 'Model checking completed. No error has been found' "$report/$profile.log"
  rg -q '0 states left on queue' "$report/$profile.log"
  rg 'states generated, .*distinct states found|depth of the complete state graph' "$report/$profile.log"
done
