#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightMixedCollections
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$1.cfg" FlightMixedCollections "$2" "^Error: Invariant $2 is violated" exit
  flight_print_profile "$1"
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
