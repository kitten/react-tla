#!/bin/sh
# Run only the standalone model in a fresh evidence directory. The TLC jar
# argument is used with REACT_TLA_ENGINE=legacy (scripts/model-engine.sh).
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/../model-engine.sh"
engine_jar_args "$@"
set -- "$jar" "$engine_out"
mkdir "$2"
reports=$(cd "$2" && pwd)
root=$flight_root
model=$root/tree/l4/flight-wire/FlightOrderedTerminal
cp "$model.tla" "$reports/"
cd "$reports"

run() {
  label=$1
  cfg=$2
  expected=$3
  status=0
  engine_tlc 1 "$label.states" "$cfg" FlightOrderedTerminal >"$label.log" 2>&1 || status=$?
  if [ "$expected" = pass ]; then
    test "$status" = 0
    rg -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    rg -q "(Invariant|Action property) $expected is violated" "$label.log"
  fi
  rg '(^Error:.*violated|states generated|No error has been found)' "$label.log"
}

run main "$model.cfg" pass
run alt "$model.alt.cfg" pass

mutant() {
  {
    sed -e '/^INVARIANTS /d' -e '/^PROPERTIES /d' \
      -e "s/Fault = \"none\"/Fault = \"$2\"/" "$model.alt.cfg"
    case $3 in
      EndIsSilent|DiscardIsFinal) printf 'PROPERTY %s\n' "$3" ;;
      *) printf 'INVARIANT %s\n' "$3" ;;
    esac
  } >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}
mutant skip-predecessor 'skip predecessor' StreamPrefix
mutant early-stop 'early stop' StreamPrefix
mutant early-result 'early result' IteratorSlots
mutant eof-closes 'eof closes' EndIsSilent
mutant retain-on-error 'retain on error' DiscardIsFinal
mutant reject-future 'reject future' IteratorSlots
