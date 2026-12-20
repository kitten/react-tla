#!/bin/sh
# LLP 0138 B8: the scripted Run P and Run L of FlightLatePipeWitness, their
# witness and controls, and the standard FlightRejectingXFlush profiles and
# controls. Abstract model only: no run reaches React, a real writable or a
# client, and no trace is a runtime result.
# Usage: pnpm flight late-pipe-witness -- <new report dir>
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
sh "$root/conformance/flight/cases/termination/rejecting-x-flush.sh" "$reports/standard" >"$reports/standard.txt"
cat "$reports/standard.txt"
mkdir "$reports/witness"
cp "$dir/FlightLatePipeWitness.tla" "$dir/FlightRejectingXFlush.tla" "$reports/witness/"
cp "$dir/FlightLatePipeWitness.cfg" "$reports/witness/main.cfg"
cd "$reports/witness"

run() {
  if [ "$2" = Deadlock ]; then
    flight_four "$1" FlightLatePipeWitness "$2" -q '^Error: Deadlock reached'
  else
    flight_four "$1" FlightLatePipeWitness "$2" -Eq "^Error: Invariant $2 is violated"
  fi
  flight_summary '(^Error:.*(violated|reached)|distinct states found, 0|No error has been found)' witness/
}

only() { # label fault property
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e '/^INVARIANTS/d' -e '/^PROPERTY/d' main.cfg >"$1.cfg"
  printf 'INVARIANT %s\n' "$3" >>"$1.cfg"
}

run main pass

# Witness: both complete runs reach the end and differ on A's second call.
only witness-Agree none Agree
run witness-Agree Agree
grep -q 'lWire = <<<<"X", 0>>, <<"R", 0>>, <<"Y", 1>>, <<"E", 0>>, <<"Y", 2>>>>' witness-Agree.log
grep -q 'pWire = <<<<"X", 0>>, <<"R", 0>>, <<"Y", 1>>, <<"Y", 2>>, <<"E", 0>>>>' witness-Agree.log

# Controls: a faulty base step breaks a rule, or leaves a script step with
# no base step to take.
for spec in closedguard:BaseRules stalew:BaseRules errfirst:Deadlock dropresidue:Deadlock; do
  IFS=: read -r fault expected <<EOS
$spec
EOS
  only "fault-$fault" "$fault" BaseRules
  run "fault-$fault" "$expected"
done
