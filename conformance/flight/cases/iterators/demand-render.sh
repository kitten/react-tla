#!/bin/sh
# Usage: $0 <lock-matched offline worktree> <new report directory> [--record-yields|--long-fields|--text-yield-returns|--record-yield-returns]
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
mode=${3-}
case "$#:${3:-}" in
  3:--record-yields) profiles='one-record adjacent-records record-text'; config=FlightDemandRender.cfg; base=hint ;;
  3:--long-fields) profiles='long-one long-distinct long-equal'; config=FlightDemandRender.cfg; base=hint ;;
  2:) profiles='zero mixed hint'; config=FlightDemandRender.cfg; base=hint ;;
  3:--text-yield-returns) profiles='scalar record text'; config=FlightDemandRender.alt.cfg; base=scalar ;;
  3:--record-yield-returns) profiles='b18-scalar b18-record-inline b18-record-long b18-text'; config=FlightDemandRender.alt.cfg; base=scalar ;;
  *) exit 2 ;;
esac
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_render_setup "$1" "$2" 'expected everystate 0.4.13'
for profile in $profiles; do
  sed "s/\"$base\"/\"$profile\"/" "$config" >"$report/$profile.cfg"
  flight_render_pass "$profile" FlightDemandRender -coverage 1
  rg -q '0 states left on queue' "$report/$profile.log"
  rg 'states generated, .*distinct states found|depth of the complete state graph' "$report/$profile.log"
done

stage_variant() {
  mkdir "$1"
  for module in ./*.tla; do
    [ "$module" = ./FlightDemandRender.tla ] || ln -s "$PWD/$module" "$1/"
  done
}

if [ "$mode" = --long-fields ]; then
  fault="$report/swap-long-definitions"
  stage_variant "$fault"
  sed 's/THEN L!SourceText(d - 2) ELSE "none"/THEN L!SourceText(3 - (d - 2)) ELSE "none"/' \
    FlightDemandRender.tla >"$fault/FlightDemandRender.tla"
  cp "$report/long-distinct.cfg" "$fault/FlightDemandRender.cfg"
  flight_render_violation "$fault" "$fault/check.log" LongFieldReadiness -workers 1 FlightDemandRender
fi

if [ "$config" = FlightDemandRender.alt.cfg ]; then
  for name in mixed-submission reordered-submission; do
    stage_variant "$report/$name"
  done
  witness="$report/mixed-submission"
  sed 's/WitnessMixed == FALSE/WitnessMixed == TRUE/' \
    FlightDemandRender.tla >"$witness/FlightDemandRender.tla"
  for profile in $profiles; do
    flight_render_violation "$witness" "$report/$profile-mixed.log" ExcludeMixedSubmission \
      -workers 1 -config "$report/$profile.cfg" FlightDemandRender
  done

  fault="$report/reordered-submission"
  sed "s/Ordinals(issued)>>/Append(Tail(Ordinals(issued)), 1)>>/" \
    FlightDemandRender.tla >"$fault/FlightDemandRender.tla"
  cp "$report/$profile.cfg" "$fault/FlightDemandRender.cfg"
  flight_render_violation "$fault" "$fault/check.log" SubmissionOrder -workers 1 FlightDemandRender
fi
