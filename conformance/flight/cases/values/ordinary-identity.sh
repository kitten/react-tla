#!/bin/sh
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightOrdinaryIdentity
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  engine_profile "$1" "$1.cfg" FlightOrdinaryIdentity "$2" "^Error: Invariant $2 is violated" exit
  flight_print_profile "$1"
}

run main pass
run alt pass
run zero pass

control() {
  sed "s/Fault = \"none\"/Fault = \"$1\"/" alt.cfg >"$1.cfg"
  sed "s/^INVARIANTS .*/INVARIANTS $2 OrdinaryEnabled/" "$1.cfg" >"$1-preserved.cfg"
  sed "s/^INVARIANTS .*/INVARIANT $3/" "$1.cfg" >"$1-rejected.cfg"
  run "$1-preserved" pass
  run "$1-rejected" "$3"
}

control split 'ContentOracle' AliasPartition
control merge 'ContentOracle' AliasPartition
control rebind 'ContentOracle AliasPartition' RoleBinding
