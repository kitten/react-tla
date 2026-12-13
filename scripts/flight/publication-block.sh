#!/bin/sh
# LLP 0146: FlightPublicationBlock under BlockFairSpec with every property of
# LLP 0143 and the four block properties, at blocks of one, two, three and
# four entries, terminal and followed by later entries (LLPs 0148-0150).
# Then model witnesses, split-job controls, the named mutants of
# publication-block.mutants.mjs and FlightHintResplit with a block after empty
# text rows. Regressions at fixed sizes, not the proof, not a reduction for
# every block length and not reachability in admitted runs.
# Usage: pnpm flight publication-block -- <new report dir>
set -eu
. "$(dirname -- "$0")/worker.sh"
. "$(dirname -- "$0")/model-check.sh"
test "$#" = 1
mkdir "$1"
reports=$(cd "$1" && pwd)
root=$flight_root
dir=$root/tree/l4/flight-wire
. "$root/scripts/model-engine.sh"
engine_setup tla-ts
cp "$dir/FlightOrdinaryHints.tla" "$dir/FlightIteratorHintsFlush.tla" \
  "$dir/FlightPublicationBlock.tla" "$dir/FlightHintResplit.tla" "$reports/"
cp "$dir/FlightPublicationBlock.cfg" "$reports/tree.cfg"
cp "$dir/FlightPublicationBlock.alt.cfg" "$reports/nonterminal.cfg"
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
NoCutAfterThird == ~CutAfter(BlockStart + 2)
NoHintInsideBlock == ~(\E j, k \in 1 .. Len(wire) :
  /\ InBlock(wire[j]) /\ InBlock(wire[k]) /\ wire[j][1] # "C"
  /\ \E m \in j + 1 .. k - 1 : wire[m][1] = "H")
NoOwnerWithHintQueued == ~(fl = "end" /\ reg = NReg /\ rq = <<>> /\ hq # <<>>)
NoEmptyHintBlock == ~(\E j, k \in 1 .. Len(wire) :
  /\ j + 1 < k /\ wire[j][1] = "C" /\ RB(wire[j][2]) = 0
  /\ wire[k][1] # "C" /\ wire[k][2] = BlockStart
  /\ \A m \in j + 1 .. k - 1 : wire[m][1] = "H")
\* After a block that later entries follow: a flush ends on the owner with an
\* empty queue before the next entry is pushed, or with a false sample and
\* the next entry queued. Neither is a cut inside the block.
\* NoLaterWithWholeBlock: the next entry is pushed while the whole block is
\* still queued, so no flush ran between the two jobs.
NoLaterWithWholeBlock == ~(reg > BlockEnd
  /\ \A k \in Block : \E j \in 1 .. Len(rq) : rq[j][2] = k)
NoEmptyCutAfterOwner == ~(fl = "end" /\ cap /\ RIds(sub) # <<>>
  /\ LastReg(sub) = BlockEnd /\ rq = <<>> /\ reg = BlockEnd /\ reg < NReg)
NoPressureAfterOwner == ~(fl = "end" /\ ~cap /\ RIds(sub) # <<>>
  /\ LastReg(sub) = BlockEnd /\ rq # <<>>)
=============================================================================
TLA

with() { # label base spec constant-edit checks...
  label=$1 base=$2 spec=$3 edit=$4
  shift 4
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e '/^PROPERTIES/d' "$base.cfg" >"$label.cfg"
  printf '%s\n' "$@" >>"$label.cfg"
}

# The tree profile: an empty text yield, then a block of a text definition
# pair, a model row and its owner. Then every rule of LLP 0143 on it.
check_flight_model tree FlightPublicationBlock pass
with main tree BlockFairSpec s/^// "$all" "$live"
check_flight_model main FlightPublicationBlock pass
# A block of one entry: C alone, as for an undefined return.
with one tree BlockFairSpec 's/^  BlockStart = .*/  BlockStart = 6/;s/^  BlockEnd = .*/  BlockEnd = 6/' "$all" "$live"
check_flight_model one FlightPublicationBlock pass
# A block of two entries, the writer row and C (LLPs 0145 and 0147).
k2='s/^  RPair = .*/  RPair = {3}/;s/^  PBytes = .*/  PBytes = {303}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 602}/;s/^  NReg = .*/  NReg = 6/;s/^  BlockStart = .*/  BlockStart = 5/;s/^  BlockEnd = .*/  BlockEnd = 6/'
with two tree BlockFairSpec "$k2" "$all" "$live"
check_flight_model two FlightPublicationBlock pass
# A writer row that fills the staged view, and one that is a direct chunk.
with two-wide tree BlockFairSpec "$k2;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 508, 602}/" "$all" "$live"
check_flight_model two-wide FlightPublicationBlock pass
with two-direct tree BlockFairSpec "$k2;s/^  RDirect = .*/  RDirect = {5}/" "$all" "$live"
check_flight_model two-direct FlightPublicationBlock pass
# Three single rows in the block.
with three-single tree BlockFairSpec 's/^  RPair = .*/  RPair = {3}/;s/^  PBytes = .*/  PBytes = {303}/' "$all" "$live"
check_flight_model three-single FlightPublicationBlock pass
# No yields: start, root model, then a block of two.
z='s/^  NReg = .*/  NReg = 4/;s/^  RPair = .*/  RPair = {}/;s/^  PBytes = .*/  PBytes = {}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 402}/;s/^  BlockStart = .*/  BlockStart = 3/;s/^  BlockEnd = .*/  BlockEnd = 4/'
with noyield tree BlockFairSpec "$z" "$all" "$live"
check_flight_model noyield FlightPublicationBlock pass
# An accepting writable with direct hint and block rows, generator calls
# (LLP 0144) and free hint sizes.
with alt tree BlockFairSpec 's/^  Accepting = .*/  Accepting = TRUE/;s/^  HDirect = .*/  HDirect = {1}/;s/^  RDirect = .*/  RDirect = {5}/' "$all" "$live"
check_flight_model alt FlightPublicationBlock pass
with gap tree BlockFairSpec 's/^  Gap = .*/  Gap = 2/' "$all" "$live"
check_flight_model gap FlightPublicationBlock pass
with free tree BlockFairSpec 's/^  HBytes = .*/  HBytes = {105, 204, 305, 402}/' "$all" "$live"
check_flight_model free FlightPublicationBlock pass
# LLP 0148: the long text return block with a text definition content that
# overflows the staged view, and one that is a direct chunk.
with long-wide tree BlockFairSpec 's/^  RBytes = .*/  RBytes = {102, 203, 300, 408, 505, 602}/' "$all" "$live"
check_flight_model long-wide FlightPublicationBlock pass
with long-direct tree BlockFairSpec 's/^  RDirect = .*/  RDirect = {4}/' "$all" "$live"
check_flight_model long-direct FlightPublicationBlock pass
# A model shape with no admitted producer in this round: a pair and two
# single rows that a later single row, or a later pair, follows.
lt='s/^  NReg = .*/  NReg = 7/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 602, 702}/;s/^  BlockEnd = .*/  BlockEnd = 6/'
with later tree BlockFairSpec "$lt" "$all" "$live"
check_flight_model later FlightPublicationBlock pass
lp="$lt;s/^  RPair = .*/  RPair = {3, 4, 7}/;s/^  PBytes = .*/  PBytes = {303, 403, 703}/"
with later-pair tree BlockFairSpec "$lp" "$all" "$live"
check_flight_model later-pair FlightPublicationBlock pass

# LLP 0149: a block of two text definition pairs, a writer row and its owner,
# with staged contents, contents that fill the staged view, direct contents,
# and one direct and one staged content.
r2='s/^  NReg = .*/  NReg = 7/;s/^  RPair = .*/  RPair = {3, 4, 5}/;s/^  PBytes = .*/  PBytes = {303, 403, 503}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 606, 702}/;s/^  BlockEnd = .*/  BlockEnd = 7/'
with record-two tree BlockFairSpec "$r2" "$all" "$live"
check_flight_model record-two FlightPublicationBlock pass
with record-two-wide tree BlockFairSpec "$r2;s/^  RBytes = .*/  RBytes = {102, 203, 300, 408, 508, 606, 702}/" "$all" "$live"
check_flight_model record-two-wide FlightPublicationBlock pass
with record-two-direct tree BlockFairSpec "$r2;s/^  RDirect = .*/  RDirect = {4, 5}/" "$all" "$live"
check_flight_model record-two-direct FlightPublicationBlock pass
# A direct first content leaves no staged bytes, so the staged second pair
# (3 + 4 bytes) makes no write of its own.
with record-two-mixed tree BlockFairSpec "$r2;s/^  RDirect = .*/  RDirect = {4}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 504, 606, 702}/" "$all" "$live"
check_flight_model record-two-mixed FlightPublicationBlock pass
# The same block of four followed by a later row. No admitted producer gives
# it (LLP 0148 B10).
nm="$r2;s/^  NReg = .*/  NReg = 8/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 606, 702, 802}/"
with nonterminal-model tree BlockFairSpec "$nm" "$all" "$live"
check_flight_model nonterminal-model FlightPublicationBlock pass

# LLP 0150: the record yield block, p pairs and the yield row, that later
# entries follow. With p = 1 and p = 2 and C after it: staged, wide, direct
# and mixed contents and a direct owner. The alternate cfg of pnpm check is
# p = 2 with a later text pair and C.
y1='s/^  BlockEnd = .*/  BlockEnd = 5/'
with yield-one tree BlockFairSpec "$y1" "$all" "$live"
check_flight_model yield-one FlightPublicationBlock pass
y2="$r2;s/^  BlockEnd = .*/  BlockEnd = 6/"
with yield-two tree BlockFairSpec "$y2" "$all" "$live"
check_flight_model yield-two FlightPublicationBlock pass
with yield-two-wide tree BlockFairSpec "$y2;s/^  RBytes = .*/  RBytes = {102, 203, 300, 408, 508, 606, 702}/" "$all" "$live"
check_flight_model yield-two-wide FlightPublicationBlock pass
with yield-two-direct tree BlockFairSpec "$y2;s/^  RDirect = .*/  RDirect = {4, 5}/" "$all" "$live"
check_flight_model yield-two-direct FlightPublicationBlock pass
with yield-two-mixed tree BlockFairSpec "$y2;s/^  RDirect = .*/  RDirect = {4}/;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 504, 606, 702}/" "$all" "$live"
check_flight_model yield-two-mixed FlightPublicationBlock pass
with yield-two-owner-direct tree BlockFairSpec "$y2;s/^  RDirect = .*/  RDirect = {6}/" "$all" "$live"
check_flight_model yield-two-owner-direct FlightPublicationBlock pass
with nonterminal-all nonterminal BlockFairSpec s/^// "$all" "$live"
check_flight_model nonterminal-all FlightPublicationBlock pass

# Witnesses. A pressure cut after the first and after the second entry of a
# block of three, with the rest of the block queued.
with witness-NoCutAfterFirst free BlockFairSpec s/^// 'INVARIANT NoCutAfterFirst'
check_flight_model witness-NoCutAfterFirst Witness NoCutAfterFirst
with witness-NoCutAfterSecond free BlockFairSpec s/^// 'INVARIANT NoCutAfterSecond'
check_flight_model witness-NoCutAfterSecond Witness NoCutAfterSecond
# After hint stops, a hint row can fall inside the block on the wire, and
# the owner can be submitted while a hint row is still queued.
d='s/^  Repeats = .*/  Repeats = {}/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4}/'
z3='s/^  NReg = .*/  NReg = 5/;s/^  RPair = .*/  RPair = {}/;s/^  PBytes = .*/  PBytes = {}/;s/^  RBytes = .*/  RBytes = {102, 203, 305, 405, 502}/;s/^  BlockStart = .*/  BlockStart = 3/;s/^  BlockEnd = .*/  BlockEnd = 5/'
with witness-NoHintInsideBlock free BlockFairSpec "$d;$z3" 'INVARIANT NoHintInsideBlock'
check_flight_model witness-NoHintInsideBlock Witness NoHintInsideBlock
with witness-NoOwnerWithHintQueued free BlockFairSpec \
  "$d;$z;s/^  NCalls = .*/  NCalls = 5/;s/^  HDirect = .*/  HDirect = {1, 2, 3, 4, 5}/;s/^  HBytes = .*/  HBytes = {105, 204, 305, 402, 502}/" \
  'INVARIANT NoOwnerWithHintQueued'
check_flight_model witness-NoOwnerWithHintQueued Witness NoOwnerWithHintQueued
# Hint rows between an empty text row and the first byte of the block.
with witness-NoEmptyHintBlock free BlockFairSpec "$d" 'INVARIANT NoEmptyHintBlock'
check_flight_model witness-NoEmptyHintBlock Witness NoEmptyHintBlock

# A pressure cut after each of the three interior entries of the block of
# four, with the rest of the block queued.
for k in First Second Third; do
  with witness-record-two-NoCutAfter$k free BlockFairSpec "$r2" "INVARIANT NoCutAfter$k"
  check_flight_model witness-record-two-NoCutAfter$k Witness NoCutAfter$k
done

# The same two interior cuts when a later entry follows the block. At the
# boundary after the owner a flush can end with an empty queue or with a
# pressure cut.
with witness-later-NoCutAfterFirst free BlockFairSpec "$lt" 'INVARIANT NoCutAfterFirst'
check_flight_model witness-later-NoCutAfterFirst Witness NoCutAfterFirst
with witness-later-NoCutAfterSecond free BlockFairSpec "$lt" 'INVARIANT NoCutAfterSecond'
check_flight_model witness-later-NoCutAfterSecond Witness NoCutAfterSecond
with witness-later-NoEmptyCutAfterOwner free BlockFairSpec "$lt" 'INVARIANT NoEmptyCutAfterOwner'
check_flight_model witness-later-NoEmptyCutAfterOwner Witness NoEmptyCutAfterOwner
# Here the owner row overflows the staged view, so it can take the false.
with witness-later-NoPressureAfterOwner free BlockFairSpec \
  "$lt;s/^  RBytes = .*/  RBytes = {102, 203, 300, 405, 505, 606, 702}/" 'INVARIANT NoPressureAfterOwner'
check_flight_model witness-later-NoPressureAfterOwner Witness NoPressureAfterOwner

# The record yield block of LLP 0150: a pressure cut after each pair with the
# rest queued, an empty-queue cut and a pressure cut after the owner, and the
# next entry pushed while the whole block is still queued. Model states, not
# reachability in admitted runs.
with witness-yield-NoCutAfterFirst free BlockFairSpec "$y2" 'INVARIANT NoCutAfterFirst'
check_flight_model witness-yield-NoCutAfterFirst Witness NoCutAfterFirst
with witness-yield-NoCutAfterSecond free BlockFairSpec "$y2" 'INVARIANT NoCutAfterSecond'
check_flight_model witness-yield-NoCutAfterSecond Witness NoCutAfterSecond
with witness-yield-NoEmptyCutAfterOwner free BlockFairSpec "$y2" 'INVARIANT NoEmptyCutAfterOwner'
check_flight_model witness-yield-NoEmptyCutAfterOwner Witness NoEmptyCutAfterOwner
with witness-yield-NoPressureAfterOwner free BlockFairSpec "$y2" 'INVARIANT NoPressureAfterOwner'
check_flight_model witness-yield-NoPressureAfterOwner Witness NoPressureAfterOwner
with witness-yield-NoLaterWithWholeBlock free BlockFairSpec "$y2" 'INVARIANT NoLaterWithWholeBlock'
check_flight_model witness-yield-NoLaterWithWholeBlock Witness NoLaterWithWholeBlock

# Controls: without the atomic job a flush can submit a strict prefix of the
# block with the rest not yet queued.
with splitjob free FairSpec s/^// 'INVARIANT BlockWhole'
check_flight_model splitjob FlightPublicationBlock BlockWhole
with splitjob-later free FairSpec "$lt" 'INVARIANT BlockWhole'
check_flight_model splitjob-later FlightPublicationBlock BlockWhole
with splitjob-record-two free FairSpec "$r2" 'INVARIANT BlockWhole'
check_flight_model splitjob-record-two FlightPublicationBlock BlockWhole
with splitjob-yield free FairSpec "$y2" 'INVARIANT BlockWhole'
check_flight_model splitjob-yield FlightPublicationBlock BlockWhole

# The named mutants, each on its cfg (the tree profile by default) with its
# one property.
node --input-type=module - "$dir/publication-block.mutants.mjs" <<'JS' >mutants.list
import { pathToFileURL } from 'node:url';
const { default: list } = await import(pathToFileURL(process.argv[2]).href);
for (const m of list) {
  const base = m.config === undefined ? 'tree'
    : m.config === 'FlightPublicationBlock.alt.cfg' ? 'nonterminal' : null;
  if (base === null) throw new Error(`${m.name}: unknown cfg ${m.config}`);
  console.log([m.name, m.file, m.property, base].join(' '));
}
JS
while read -r name file property base; do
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
  with "$name/$name" "$base" BlockFairSpec s/^// "INVARIANT $property"
  (cd "$name" && check_flight_model "$name" FlightPublicationBlock "$property")
done <mutants.list

# LLP 0146 B5: rows 3 and 4 are a block of two after two empty text rows,
# then after one empty text row with three 1-byte hint rows.
r='INVARIANT ResplitPartition ResplitSameLog ResplitMinimal RowsOnce'
with resplit resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {1, 2}/' "$r"
check_flight_model resplit FlightHintResplit pass
with resplit-short resplit-base Spec 's/^  NReg = .*/  NReg = 4/;s/^  EmptyRows = .*/  EmptyRows = {2}/;s/^  NHint = .*/  NHint = 3/;s/^  HLen = .*/  HLen = 1/' "$r"
check_flight_model resplit-short FlightHintResplit pass
