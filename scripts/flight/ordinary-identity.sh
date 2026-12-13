#!/bin/sh
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightOrdinaryIdentity
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightOrdinaryIdentity.zero.cfg" "$reports/zero.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 1 "$label.states" "$label.cfg" FlightOrdinaryIdentity >"$label.log" 2>&1 || status=$?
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
  sed "s/^INVARIANTS .*/INVARIANTS $2 OrdinaryEnabled/" "$1.cfg" >"$1-preserved.cfg"
  sed "s/^INVARIANTS .*/INVARIANT $3/" "$1.cfg" >"$1-rejected.cfg"
  run "$1-preserved" pass
  run "$1-rejected" "$3"
}

control split 'ContentOracle' AliasPartition
control merge 'ContentOracle' AliasPartition
control rebind 'ContentOracle AliasPartition' RoleBinding
