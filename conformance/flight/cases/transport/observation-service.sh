#!/bin/sh
# LLP 0141: main, alt and zero profiles of FlightObservationService under
# FairSpec, reachability witnesses and model-only controls. Regressions at
# fixed sizes, not the proof.
# Usage: pnpm flight observation-service -- <new report dir>
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$dir/FlightObservationService
flight_stage_profiles "$model" "$reports"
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

with() { flight_config PROPERTIES "$@"; }

check_flight_model main FlightObservationService pass
check_flight_model alt FlightObservationService pass
check_flight_model zero FlightObservationService pass

# A fulfilled text cell with every registration.
with text main FairSpec 's/^  Form = .*/  Form = "text"/' \
  'INVARIANT AtMostOnce OutcomeOnly AbsentSilent RecipeNotOutcome' \
  'PROPERTIES Stable ExactlyOnce NativeContinuation'
check_flight_model text FlightObservationService pass

# Witnesses: each situation that the properties cover is reachable.
for w in NoRetainedRecipe NoLateInit NoSharedList NoReentrantCall NoNestedAwait \
    NoAwaitThen NoJ1AfterSettle; do
  with "witness-$w" main FairSpec s/^// "INVARIANT $w"
  check_flight_model "witness-$w" Witness "$w"
done
with witness-NoCatch alt FairSpec s/^// 'INVARIANT NoCatch'
check_flight_model witness-NoCatch Witness NoCatch

# Controls. With no fairness, a registration can wait for ever.
with noservice main Spec s/^// 'PROPERTY ExactlyOnce'
check_flight_model noservice FlightObservationService ExactlyOnce
# Without host job service (H3), a path-N registration is not observed.
sed -e 's/^SPECIFICATION .*/SPECIFICATION NoJobs/' -e '/^INVARIANT/d' -e '/^PROPERTIES/d' main.cfg >nojobs.cfg
printf '%s\n' 'PROPERTY ExactlyOnce' >>nojobs.cfg
cat >NoJobService.tla <<'EOF'
---------------------------- MODULE NoJobService ----------------------------
EXTENDS FlightObservationService
NoJobs == Spec /\ WF_vars(Fill) /\ WF_vars(Call)
=============================================================================
EOF
check_flight_model nojobs NoJobService ExactlyOnce
# Unadmitted: a retained recipe whose on-demand initialization fails.
with initfail main FairSpec 's/^  InitOK = .*/  InitOK = FALSE/' 'PROPERTY ExactlyOnce'
check_flight_model initfail FlightObservationService ExactlyOnce
