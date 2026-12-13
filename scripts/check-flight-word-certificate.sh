#!/bin/sh
# LLP 0134: main, alt, zero and single-shot profiles, witnesses, premise
# controls and fault controls of FlightWordCertificate. Abstract model only.
# Q64 evidence is FlightRejectingX (check-flight-rejecting-x.sh), not this model.
# Usage: check-flight-word-certificate.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
model=$root/tree/l4/flight-wire/FlightWordCertificate
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$model.tla" "$reports/"
cp "$model.cfg" "$reports/main.cfg"
cp "$model.alt.cfg" "$reports/alt.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightWordCertificate.zero.cfg" "$reports/zero.cfg"
cp "$root/tree/l4/flight-wire/manual-configs/FlightWordCertificate.single.cfg" "$reports/single.cfg"
cd "$reports"

run() {
  label=$1 expected=$2 status=0
  engine_tlc 4 "" "$label.cfg" FlightWordCertificate.tla >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    assumption)
      test "$status" != 0
      grep -q '^Error: Assumption .* is false' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: (Invariant|Action property|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*(violated|is false)|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

only() { # label base fault property [sed]
  sed -e "s/Fault = \"none\"/Fault = \"$3\"/" -e '/^INVARIANTS/d' -e '/^PROPERTIES/d' "$2.cfg" >"$1.cfg"
  case $4 in
    NoEofGrant|EventuallyCompletes) printf 'PROPERTY %s\n' "$4" >>"$1.cfg" ;;
    *) printf 'INVARIANT %s\n' "$4" >>"$1.cfg" ;;
  esac
  if [ "$#" = 5 ]; then sed -i.bak "$5" "$1.cfg"; rm -f "$1.cfg.bak"; fi
}

run main pass
run alt pass
run zero pass
run single pass

# Witnesses: a late symbol writer, a moved first materialization and a call
# before the terminal are reachable. These are model scenarios only.
only witness-SymbolBeforeRead alt none SymbolBeforeRead; run witness-SymbolBeforeRead SymbolBeforeRead
only witness-NoEarlyCall alt none NoEarlyCall; run witness-NoEarlyCall NoEarlyCall
only witness-MaterializerFixed main none MaterializerFixed; run witness-MaterializerFixed MaterializerFixed

# Premises. The rejecting alt profile needs an accepting writable: with a
# regular stop E can precede an item. A surplus call on a rejecting X is
# outside the model's call domain, so that program is refused, not checked.
only premise-accepting alt none TerminalOwned 's/Accepting = TRUE/Accepting = FALSE/'
run premise-accepting TerminalOwned
sed 's/CallsA = 2/CallsA = 3/' alt.cfg >domain-surplus.cfg
run domain-surplus assumption

for spec in resymbol:alt:ReservationConserved collide:alt:FramingAdmitted \
  defafter:alt:EmptySuccessor latetext:alt:InstallBeforeRead \
  startlate:alt:InstallBeforeRead early:alt:GrantSound \
  eofgrant:alt:NoEofGrant termearly:alt:TerminalOwned nolate:alt:EventuallyCompletes \
  copy:main:CompletedAgrees; do
  IFS=: read -r fault base property <<EOS
$spec
EOS
  only "fault-$fault" "$base" "$fault" "$property"
  run "fault-$fault" "$property"
done
