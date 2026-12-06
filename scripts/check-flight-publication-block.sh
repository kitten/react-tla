#!/bin/sh
# LLP 0146: FlightPublicationBlock under BlockFairSpec with every property of
# LLP 0143 and the four block properties, at blocks of one, two and three
# entries. Then reachability witnesses, a split-job control, the named
# mutants of publication-block.mutants.mjs and FlightHintResplit with a block
# after empty text rows. Regressions at fixed sizes, not the proof and not a
# reduction for every block length.
# Usage: check-flight-publication-block.sh <new report dir>
set -eu
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dir=$root/tree/l4/flight-wire
cli=$root/node_modules/tla-ts/dist/cli.js
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" \
  "$dir/FlightPublicationBlock.tla" "$dir/FlightHintResplit.tla" "$reports/"
cp "$dir/FlightPublicationBlock.cfg" "$reports/tree.cfg"
cp "$dir/FlightHintResplit.cfg" "$reports/resplit-base.cfg"
cd "$reports"

all='INVARIANT RenderAtomic NoHintStop StagedBytes CutShape PairAtomic Erasure RegularFifo SafeClose HintsFirst BlockWhole InteriorPressure BlockNoClose OwnerAfterDefs'
live='PROPERTIES Refines Completes'

# Each witness is violated when the named situation is reachable.
cat >Witness.tla <<'TLA'
------------------------------ MODULE Witness ------------------------------
EXTENDS FlightPublicationBlock
LastReg(s) == RIds(s)[Len(RIds(s))]
CutAfter(k) == fl = "end" /\ ~cap /\ RIds(sub) # <<>> /\ LastReg(sub) = k
  /\ Queued
NoCutAfterFirst == ~CutAfter(BlockStart)
NoCutAfterSecond == ~CutAfter(BlockStart + 1)
NoHintInsideBlock == ~(\E j, k \in 1 .. Len(wire) :
  /\ InBlock(wire[j]) /\ InBlock(wire[k]) /\ wire[j][1] # "C"
  /\ \E m \in j + 1 .. k - 1 : wire[m][1] = "H")
NoOwnerWithHintQueued == ~(fl = "end" /\ reg = NReg /\ rq = <<>> /\ hq # <<>>)
NoEmptyHintBlock == ~(\E j, k \in 1 .. Len(wire) :
  /\ j + 1 < k /\ wire[j][1] = "C" /\ RB(wire[j][2]) = 0
  /\ wire[k][1] # "C" /\ wire[k][2] = BlockStart
  /\ \A m \in j + 1 .. k - 1 : wire[m][1] = "H")
=============================================================================
TLA

run() { # label module expected
  label=$1 module=$2 expected=$3 status=0
  node "$cli" -workers 4 -config "$label.cfg" "$module.tla" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  case $expected in
    pass)
      test "$status" = 0
      grep -q 'Model checking completed. No error has been found' "$label.log" ;;
    *)
      test "$status" != 0
      grep -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log" ;;
  esac
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}

with() { # label base spec constant-edit checks...
  label=$1 base=$2 spec=$3 edit=$4
  shift 4
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e '/^PROPERTIES/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

# The tree profile: an empty text yield, then a block of a text definition
# pair, a model row and its owner. Then every rule of LLP 0143 on it.
run tree FlightPublicationBlock pass
with main tree BlockFairSpec s/^// "$all" "$live"
run main FlightPublicationBlock pass
# A block of one entry: C alone, as for an undefined return.
with one tree BlockFairSpec 's/^  BlockStart = .*/  BlockStart = 6/' "$all" "$live"
run one FlightPublicationBlock pass
# A block of two entries, the writer row and C (LLPs 0145 and 0147).
k2='s/^  RPair = .*/  RPair = {3}/;s/^  PBytes = .*/  PBytes = {303}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 602}/;s/^  NReg = .*/  NReg = 6/;s/^  BlockStart = .*/  BlockStart = 5/'
with two tree BlockFairSpec "$k2" "$all" "$live"
run two FlightPublicationBlock pass
# A writer row that fills the staged view, and one that is a direct chunk.
with two-wide tree BlockFairSpec "$k2;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 508, 602}/" "$all" "$live"
run two-wide FlightPublicationBlock pass
with two-direct tree BlockFairSpec "$k2;s/^  RDirect = .*/  RDirect = {5}/" "$all" "$live"
run two-direct FlightPublicationBlock pass
# Three single rows in the block.
with three-single tree BlockFairSpec 's/^  RPair = .*/  RPair = {3}/;s/^  PBytes = .*/  PBytes = {303}/' "$all" "$live"
run three-single FlightPublicationBlock pass
# No yields: start, root model, then a block of two.
z='s/^  NReg = .*/  NReg = 4/;s/^  RPair = .*/  RPair = {}/;s/^  PBytes = .*/  PBytes = {}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 402}/;s/^  BlockStart = .*/  BlockStart = 3/'
with noyield tree BlockFairSpec "$z" "$all" "$live"
run noyield FlightPublicationBlock pass
# An accepting writable with direct hint and block rows, generator calls
# (LLP 0144) and free hint sizes.
with alt tree BlockFairSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {5}/' "$all" "$live"
run alt FlightPublicationBlock pass
with gap tree BlockFairSpec 's/^  Gap = .*/  Gap = 2/' "$all" "$live"
run gap FlightPublicationBlock pass
with free tree BlockFairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' "$all" "$live"
run free FlightPublicationBlock pass

# Witnesses. A pressure cut after the first and after the second entry of a
# block of three, with the rest of the block queued.
with witness-NoCutAfterFirst free BlockFairSpec s/^// 'INVARIANT NoCutAfterFirst'
run witness-NoCutAfterFirst Witness NoCutAfterFirst
with witness-NoCutAfterSecond free BlockFairSpec s/^// 'INVARIANT NoCutAfterSecond'
run witness-NoCutAfterSecond Witness NoCutAfterSecond
# After hint stops, a hint row can fall inside the block on the wire, and
# the owner can be submitted while a hint row is still queued.
d='s/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4}/'
z3='s/^  NReg = .*/  NReg = 5/;s/^  RPair = .*/  RPair = {}/;s/^  PBytes = .*/  PBytes = {}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 405, 502}/;s/^  BlockStart = .*/  BlockStart = 3/'
with witness-NoHintInsideBlock free BlockFairSpec "$d;$z3" 'INVARIANT NoHintInsideBlock'
run witness-NoHintInsideBlock Witness NoHintInsideBlock
with witness-NoOwnerWithHintQueued free BlockFairSpec \
  "$d;$z;s/^  NCalls = .*/  NCalls = 5/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5}/;s/^  HBytes = .*/  HBytes = {105, 204, 305, 402, 502}/" \
  'INVARIANT NoOwnerWithHintQueued'
run witness-NoOwnerWithHintQueued Witness NoOwnerWithHintQueued
# Hint rows between an empty text row and the first byte of the block.
with witness-NoEmptyHintBlock free BlockFairSpec "$d" 'INVARIANT NoEmptyHintBlock'
run witness-NoEmptyHintBlock Witness NoEmptyHintBlock

# Control: without the atomic job a flush can submit a strict prefix of the
# block with the rest not yet queued.
with splitjob free FairSpec s/^// 'INVARIANT BlockWhole'
run splitjob FlightPublicationBlock BlockWhole

# The named mutants, each on the tree profile with its one property.
node --input-type=module - "$dir/publication-block.mutants.mjs" <<'JS' >mutants.list
import { pathToFileURL } from 'node:url';
const { default: list } = await import(pathToFileURL(process.argv[2]).href);
for (const m of list) console.log([m.name, m.file, m.property].join(' '));
JS
while read -r name file property; do
  mkdir "$name"
  cp FlightOrdinaryHints.tla FlightIteratorHintsFlush.tla FlightPublicationBlock.tla "$name/"
  node --input-type=module - "$dir/publication-block.mutants.mjs" "$name" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { default: list } = await import(pathToFileURL(process.argv[2]).href);
const m = list.find((x) => x.name === process.argv[3]);
const path = `${m.name}/${m.file}`;
const text = readFileSync(path, 'utf8');
if (text.split(m.find).length !== 2) throw new Error(`${m.name}: no single match`);
writeFileSync(path, text.replace(m.find, () => m.replace));
JS
  with "$name/$name" tree BlockFairSpec s/^// "INVARIANT $property"
  (cd "$name" && run "$name" FlightPublicationBlock "$property")
done <mutants.list

# LLP 0146 B5: rows 3 and 4 are a block of two after two empty text rows,
# then after one empty text row with three 1-byte hint rows.
r='INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
with resplit resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {1, 2}/' "$r"
run resplit FlightHintResplit pass
with resplit-short resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {2}/;s/^  NHint = .*/  NHint = 3/;s/^  HLen = .*/  HLen = 1/' "$r"
run resplit-short FlightHintResplit pass
