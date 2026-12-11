#!/bin/sh
# Usage: $0 <lock-matched offline worktree> <new report directory> [--record-yields|--long-fields]
set -eu
mode=${3-}
case "$mode" in
  '') test "$#" = 2; set -- "$1" "$2" zero mixed hint ;;
  --record-yields) test "$#" = 3; set -- "$1" "$2" one-record adjacent-records record-text ;;
  --long-fields) test "$#" = 3; set -- "$1" "$2" long-one long-distinct long-equal ;;
  *) exit 2 ;;
esac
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
shift 2
for profile do
  sed "s/\"mixed\"/\"$profile\"/" FlightDemandRender.cfg >"$report/$profile.cfg"
  "$engine" -workers 4 -coverage 1 -config "$report/$profile.cfg" FlightDemandRender >"$report/$profile.log" 2>&1
  rg -q 'Model checking completed. No error has been found' "$report/$profile.log"
  rg -q '0 states left on queue' "$report/$profile.log"
  rg 'states generated, .*distinct states found|depth of the complete state graph' "$report/$profile.log"
done

if [ "$mode" = --long-fields ]; then
  fault="$report/swap-long-definitions"
  mkdir "$fault"
  for module in ./*.tla; do
    [ "$module" = ./FlightDemandRender.tla ] || ln -s "$PWD/$module" "$fault/"
  done
  sed 's/THEN L!SourceText(d - 2) ELSE "none"/THEN L!SourceText(3 - (d - 2)) ELSE "none"/' \
    FlightDemandRender.tla >"$fault/FlightDemandRender.tla"
  cp "$report/long-distinct.cfg" "$fault/FlightDemandRender.cfg"
  status=0
  (cd "$fault" && "$engine" -workers 1 FlightDemandRender) >"$fault/check.log" 2>&1 || status=$?
  test "$status" = 12
  rg 'Invariant LongFieldReadiness is violated' "$fault/check.log"
fi
