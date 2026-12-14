#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$flight_root/scripts/flight/model-check.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightOrdinaryIdentity
flight_stage_profiles "$model" "$reports"
cd "$reports"

run() {
  flight_expect_profile "$1" "$1.cfg" FlightOrdinaryIdentity "$2" "^Error: Invariant $2 is violated" exit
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
