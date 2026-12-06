#!/bin/sh
# LLP 0138 B8: the scripted Run P and Run L of FlightLatePipeWitness, their
# witness and controls, and the standard FlightRejectingXFlush profiles and
# controls. Abstract model only: no run reaches React, a real writable or a
# client, and no trace is a runtime result.
# Usage: check-flight-late-pipe-witness.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
sh "$root/scripts/check-flight-rejecting-x-flush.sh" "$reports/standard" >"$reports/standard.txt"
cat "$reports/standard.txt"
mkdir "$reports/witness"
cp "$dir/FlightLatePipeWitness.tla" "$dir/FlightRejectingXFlush.tla" "$reports/witness/"
cp "$dir/FlightLatePipeWitness.cfg" "$reports/witness/main.cfg"
cd "$reports/witness"

run() {
  label=$1 expected=$2 status=0
  node "$cli" -workers 4 -config "$label.cfg" FlightLatePipeWitness.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    Deadlock)
      test "$status" != 0
      grep -q '^Error: Deadlock reached' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: Invariant $expected is violated" "$label.log" ;;
  esac
  printf 'witness/%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*(violated|reached)|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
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
