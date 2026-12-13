#!/bin/sh
# LLP 0165: main, alt and wide profiles, the inductive step, witnesses,
# fault controls and reduction controls of FlightScalarIndependence.
# Abstract model only.
# Usage: check-flight-scalar-independence.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightScalarIndependence
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$model.tla" "$model"Step.tla "$model"Step.cfg "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightScalarIndependence.wide.cfg" "$reports/wide.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightScalarIndependence.collapse.cfg" "$reports/fault-collapse.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  module=${3:-FlightScalarIndependence}
  engine_tlc 4 "" "$label.cfg" "$module.tla" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: Invariant $expected is violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0)' "$label.log" | tr '\n' ' '
  printf '\n'
}

only() { # label base fault invariant...
  label=$1 base=$2 fault=$3
  shift 3
  sed -e "s/Fault = \"none\"/Fault = \"$fault\"/" -e '/^INVARIANTS/d' "$base.cfg" >"$label.cfg"
  printf 'INVARIANTS %s\n' "$*" >>"$label.cfg"
}

run main pass
run alt pass
run wide pass
cp FlightScalarIndependenceStep.cfg step.cfg
run step pass FlightScalarIndependenceStep

# Witnesses: a symbol placeholder, a repeated key that reuses one definition,
# and a completed run under a renaming that moves an input content.
only witness-NoPlaceholder main none NoPlaceholder; run witness-NoPlaceholder NoPlaceholder
only witness-NoRepeatHit main none NoRepeatHit; run witness-NoRepeatHit NoRepeatHit
only witness-NoMovingRename main none NoMovingRename; run witness-NoMovingRename NoMovingRename

# Fault controls: each benign model fault is caught by its property.
run fault-collapse DistinguishPreserved
for spec in keyorder:alt:Lockstep \
  peek:main:GuardsAgree epochalias:main:CompletedAgrees \
  lateplaceholder:main:CompletedAgrees dropone:main:ViolationPreserved; do
  IFS=: read -r fault base property <<EOS
$spec
EOS
  only "fault-$fault" "$base" "$fault" "$property"
  run "fault-$fault" "$property"
done

# Reduction controls. A content-generic convergence fault keeps the lockstep
# and its violation under every checked renaming. A content-dependent
# schedule or ID fault passes the convergence check alone.
for fault in epochalias lateplaceholder; do
  only "reduce-$fault" main "$fault" GuardsAgree Lockstep DistinguishPreserved ViolationPreserved
  run "reduce-$fault" pass
done
only blind-peek main peek CompletedAgrees; run blind-peek pass
only blind-keyorder alt keyorder CompletedAgrees; run blind-keyorder pass

# A benign unplanted action mutant: one key's import row goes first. The
# lockstep and the step check catch it; the convergence check alone does not.
mkdir front
node -e '
const fs = require("fs");
const [from, to] = process.argv.slice(1);
const find = "!.impQ = Append(@, Row(\"imp\", st.next, {}, v.c))]";
const text = fs.readFileSync(from, "utf8");
if (text.split(find).length !== 2) process.exit(1);
fs.writeFileSync(to, text.replace(find, () =>
  "!.impQ = IF v.c = Key0 THEN <<Row(\"imp\", st.next, {}, v.c)>> \\o @ ELSE " + find.slice(9)));
' FlightScalarIndependence.tla front/FlightScalarIndependence.tla
cp FlightScalarIndependenceStep.tla front/
cd front
only front-main ../main none Lockstep; run front-main Lockstep
only front-step ../step none StepLockstep; run front-step StepLockstep FlightScalarIndependenceStep
only blind-front ../main none WellFormed CompletedAgrees; run blind-front pass
