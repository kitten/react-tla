#!/bin/sh
# Usage: $0 <lock-matched offline worktree> <new report directory> [--record-yields|--long-fields|--text-yield-returns|--record-yield-returns]
set -eu
mode=${3-}
case "$#:${3:-}" in
  3:--record-yields) profiles='one-record adjacent-records record-text'; config=FlightDemandRender.cfg; base=hint ;;
  3:--long-fields) profiles='long-one long-distinct long-equal'; config=FlightDemandRender.cfg; base=hint ;;
  2:) profiles='zero mixed hint'; config=FlightDemandRender.cfg; base=hint ;;
  3:--text-yield-returns) profiles='scalar record text'; config=FlightDemandRender.alt.cfg; base=scalar ;;
  3:--record-yield-returns) profiles='b18-scalar b18-record-inline b18-record-long b18-text'; config=FlightDemandRender.alt.cfg; base=scalar ;;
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
for profile in $profiles; do
  sed "s/\"$base\"/\"$profile\"/" "$config" >"$report/$profile.cfg"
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

if [ "$config" = FlightDemandRender.alt.cfg ]; then
  for name in mixed-submission reordered-submission; do
    mkdir "$report/$name"
    for module in ./*.tla; do
      [ "$module" = ./FlightDemandRender.tla ] || ln -s "$PWD/$module" "$report/$name/"
    done
  done
  witness="$report/mixed-submission"
  sed 's/WitnessMixed == FALSE/WitnessMixed == TRUE/' \
    FlightDemandRender.tla >"$witness/FlightDemandRender.tla"
  for profile in $profiles; do
    status=0
    (cd "$witness" && "$engine" -workers 1 -config "$report/$profile.cfg" FlightDemandRender) \
      >"$report/$profile-mixed.log" 2>&1 || status=$?
    test "$status" = 12
    rg 'Invariant ExcludeMixedSubmission is violated' "$report/$profile-mixed.log"
  done

  fault="$report/reordered-submission"
  sed "s/Ordinals(issued)>>/Append(Tail(Ordinals(issued)), 1)>>/" \
    FlightDemandRender.tla >"$fault/FlightDemandRender.tla"
  cp "$report/$profile.cfg" "$fault/FlightDemandRender.cfg"
  status=0
  (cd "$fault" && "$engine" -workers 1 FlightDemandRender) >"$fault/check.log" 2>&1 || status=$?
  test "$status" = 12
  rg 'Invariant SubmissionOrder is violated' "$fault/check.log"
fi
