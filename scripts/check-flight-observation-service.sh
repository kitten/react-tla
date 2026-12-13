#!/bin/sh
# LLP 0141: main, alt and zero profiles of FlightObservationService under
# FairSpec, reachability witnesses and model-only controls. Regressions at
# fixed sizes, not the proof.
# Usage: check-flight-observation-service.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightObservationService.tla" "$reports/"
cp "$dir/FlightObservationService.cfg" "$reports/main.cfg"
cp "$dir/FlightObservationService.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightObservationService.zero.cfg" "$reports/zero.cfg"
cd "$reports"

# Each witness is violated when the named situation is reachable.
cat >Witness.tla <<'EOF'
------------------------------ MODULE Witness ------------------------------
EXTENDS FlightObservationService
NoRetainedRecipe == st # "Recipe"
NoLateInit == ~(st = "Ful" /\ wq = <<>> /\ reg[3] /\ \A r \in Regs : calls[r] = 0)
NoSharedList == Len(resL) < 3
NoReentrantCall == ~(note[6] = 1 /\ wq # <<>>)
NoNestedAwait == note[7] = 0
NoAwaitThen == note[8] = 0
NoJ1AfterSettle == ~(Settled /\ \E i \in 1 .. Len(jobs) : jobs[i] = <<"J1", 5>>)
NoCatch == calls[3] = 0
=============================================================================
EOF

run() { # label module expected
  label=$1 module=$2 expected=$3 status=0
  engine_tlc 4 "" "$label.cfg" "$module.tla" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

with() { # label base spec constant-edit checks...
  label=$1 base=$2 spec=$3 edit=$4
  shift 4
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e '/^PROPERTIES/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

run main FlightObservationService pass
run alt FlightObservationService pass
run zero FlightObservationService pass

# A fulfilled text cell with every registration.
with text main FairSpec 's/^  Form = .*/  Form = "text"/' \
  'INVARIANT AtMostOnce OutcomeOnly AbsentSilent RecipeNotOutcome' \
  'PROPERTIES Stable ExactlyOnce NativeContinuation'
run text FlightObservationService pass

# Witnesses: each situation that the properties cover is reachable.
for w in NoRetainedRecipe NoLateInit NoSharedList NoReentrantCall NoNestedAwait \
    NoAwaitThen NoJ1AfterSettle; do
  with "witness-$w" main FairSpec s/^// "INVARIANT $w"
  run "witness-$w" Witness "$w"
done
with witness-NoCatch alt FairSpec s/^// 'INVARIANT NoCatch'
run witness-NoCatch Witness NoCatch

# Controls. With no fairness, a registration can wait for ever.
with noservice main Spec s/^// 'PROPERTY ExactlyOnce'
run noservice FlightObservationService ExactlyOnce
# Without host job service (H3), a path-N registration is not observed.
sed -e 's/^SPECIFICATION .*/SPECIFICATION NoJobs/' -e '/^INVARIANT/d' -e '/^PROPERTIES/d' main.cfg >nojobs.cfg
printf '%s\n' 'PROPERTY ExactlyOnce' >>nojobs.cfg
cat >NoJobService.tla <<'EOF'
---------------------------- MODULE NoJobService ----------------------------
EXTENDS FlightObservationService
NoJobs == Spec /\ WF_vars(Fill) /\ WF_vars(Call)
=============================================================================
EOF
run nojobs NoJobService ExactlyOnce
# Unadmitted: a retained recipe whose on-demand initialization fails.
with initfail main FairSpec 's/^  InitOK = .*/  InitOK = FALSE/' 'PROPERTY ExactlyOnce'
run initfail FlightObservationService ExactlyOnce
