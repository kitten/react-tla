#!/bin/sh
set -eu
test "$#" = 2
jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
test -f "$jar"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightMixedCollections
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/scripts/FlightMixedCollections.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  java -cp "$jar" tlc2.TLC -workers 1 -metadir "$label.states" -config "$label.cfg" FlightMixedCollections >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "^Error: Invariant $expected is violated" "$label.log"
  fi
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
}

run main pass
run alt pass
run zero pass

control() {
  sed "s/Fault = \"none\"/Fault = \"$1\"/" alt.cfg >"$1.cfg"
  sed "s/^INVARIANTS .*/INVARIANTS $2/" "$1.cfg" >"$1-preserved.cfg"
  sed "s/^INVARIANTS .*/INVARIANT $3/" "$1.cfg" >"$1-rejected.cfg"
  run "$1-preserved" pass
  run "$1-rejected" "$3"
}

sed -e 's/Fault = "none"/Fault = "early"/' -e 's/^INVARIANTS .*/INVARIANT WriterReady/' alt.cfg >early.cfg
run early WriterReady
control reverse WriterReady Payload
control merge WriterReady Payload
control coalesce WriterReady Payload
control copy 'WriterReady Payload' AliasPartition
control rebind 'WriterReady Payload AliasPartition' RoleBinding
control recharge 'WriterReady Payload AliasPartition RoleBinding NoSettlementDebt HandleRoles' HandleCharge
control split 'WriterReady Payload RoleBinding HandleCharge NoSettlementDebt' AliasPartition
control debt 'WriterReady Payload AliasPartition RoleBinding HandleCharge HandleRoles' NoSettlementDebt
