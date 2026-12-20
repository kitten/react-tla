#!/bin/sh
# LLP 0134: main, alt, zero and single-shot profiles, witnesses, premise
# controls and fault controls of FlightWordCertificate. Abstract model only.
# Surplus-read failure evidence is FlightRejectingX (`pnpm flight rejecting-x`), not this model.
# Usage: pnpm flight word-certificate -- <new report dir>
set -eu
flight_helpers=$(dirname -- "$0")/../../shell
. "$flight_helpers/worker.sh"
. "$flight_root/conformance/flight/shell/model-check.sh"
flight_reports "$@"
model=$root/tree/l4/flight-wire/FlightWordCertificate
flight_stage_profiles "$model" "$reports"
cp "$root/tree/l4/flight-wire/manual-configs/FlightWordCertificate.single.cfg" "$reports/single.cfg"
cd "$reports"

run() {
  if [ "$2" = assumption ]; then
    flight_four "$1" FlightWordCertificate "$2" -q '^Error: Assumption .* is false'
  else
    flight_four "$1" FlightWordCertificate "$2" -Eq "^Error: (Invariant|Action property|Temporal property) $2 (is|was) violated"
  fi
  flight_summary '(^Error:.*(violated|is false)|distinct states found, 0|No error has been found)'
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
