import transport from './entry-transport.proofs.mjs';
import bound from './submitted-bound.proofs.mjs';

const proof = 'FlightTransportBindingProof.tla';
const transportProof = 'FlightEntryTransportProof.tla';
const transportFile = 'FlightEntryTransport.tla';
const core = 'FlightIteratorFlushCore.tla';
const flush = 'FlightIteratorHintsFlush.tla';
const liveTransport = 'FlightEntryTransportLive.tla';
// LLP 0176 B9. The live modules do not load in the prover. RIds is pinned by
// text to FlightIteratorHintsFlush, and NSub, Transport and TransportSteps to
// FlightEntryTransportLive, so LiveBinding proves the two checked properties
// of B7 for every size. The core steps are pinned as in B8. TInit and
// LastUnique are not the goal of the B7 entry, so their statements are pinned.
const rIds = "RIds(s) == LET r == SelectSeq(s, LAMBDA c : c[1] \\in {\"R\", \"P\"}) IN\n             [k \\in 1 .. Len(r) |-> r[k][2]]\n";
const nSub = "NSub == Len(RIds(wire \\o sub))\n";
export default {
  module: proof,
  instances: ['FlightEntryTransportProof'],
  deps: [
    { file: core, extends: bound.deps[0].extends },
    { file: transportProof, extends: transport.extends },
    { file: transportFile, extends: transport.deps[0].extends },
  ],
  extends: 'EXTENDS FlightIteratorFlushCore, TLAPS',
  goal: 'THEOREM LiveBinding == Spec => /\\ [](TR!TOK(sub, NSub))',
  laws: "\\* The binding: the live state is a transport state with the live count\n\\* NSub, and the queue holds the entries NSub + 1 .. reg.\nBInv ==\n  /\\ TR!TOK(sub, NSub)\n  /\\ RqOK(rq, NSub, reg)\n  /\\ hq \\in Seq(Nat \\ {0}) /\\ pc \\in Nat \\ {0}\n  /\\ Idle => sub = <<>>\n",
  uses: [{ file: transportProof, goal: transport.goal }],
  premises: [
    { file: proof, text: `TR == INSTANCE FlightEntryTransportProof\n\n${rIds}\n${nSub}` },
    { file: proof, text: "THEOREM LiveBinding == Spec => /\\ [](TR!TOK(sub, NSub))\n                               /\\ [][TR!TStep(sub, sub', NSub, NSub')]_vars\n" },
    { file: proof, text: "IdsInOrder == RIds(wire \\o sub) = [k \\in 1 .. NSub |-> k]\n" },
    { file: proof, text: "THEOREM LiveSubmittedIds == Spec => []IdsInOrder\n" },
    { file: proof, text: "THEOREM SubmittedIndex == ASSUME BInv, NEW n, TR!TOK(sub, n) PROVE n = NSub\n" },
    { file: transportProof, text: "LEMMA TInit == ASSUME wire = <<>>, rd = 0, dec = <<>> PROVE TOK(<<>>, 0)\n" },
    { file: transportProof, text: "LEMMA LastUnique == ASSUME NEW w, NEW n \\in Nat, NEW m1, NEW m2, Last(w, n, m1), Last(w, n, m2)\n  PROVE m1 = m2\n" },
    ...transport.premises,
    ...bound.premises.filter(({ file }) => file === core),
  ],
  live: [
    { file: flush, text: rIds },
    { file: liveTransport, text: `TR == INSTANCE FlightEntryTransport\n${nSub}` },
    { file: liveTransport, text: 'Transport == TR!TOK(sub, NSub)\n' },
    { file: liveTransport, text: "TransportSteps == [][TR!TStep(sub, sub', NSub, NSub')]_vars\n" },
    ...transport.live,
    ...bound.live,
  ],
  mutants: [
    // live step edits: a skipped ID; two IDs per push; a pair split; a hint
    // chunk as a regular row; a dropped row read; sub kept after hand-over
    { name: "binding-skip-id", file: core,
      find: "rq' = rq \\o Chunks(reg + 1)", replace: "rq' = rq \\o Chunks(reg + 2)", theorem: "QueueB" },
    { name: "binding-push-twice", file: core,
      find: "reg' = reg + 1 /\\ ids' = ids + 1", replace: "reg' = reg + 2 /\\ ids' = ids + 1", theorem: "QueueB" },
    { name: "binding-pair-split", file: core,
      find: 'Width == IF Head(rq)[1] = "P" THEN 2 ELSE 1', replace: 'Width == 1', theorem: "StepB" },
    { name: "binding-hint-as-row", file: core,
      find: 'Entry(<<<<"H", Head(hq)>>>>, "reg")', replace: 'Entry(<<<<"R", Head(hq)>>>>, "reg")', theorem: "StepB" },
    { name: "binding-row-read-dropped", file: core,
      find: "/\\ rd' = rd + 1 /\\ dec' = Append(dec, wire[rd + 1][2])", replace: "/\\ rd' = rd + 1 /\\ dec' = dec", theorem: "StepB" },
    { name: "binding-handover-keeps-sub", file: core,
      find: "/\\ wire' = wire \\o sub /\\ acc' = acc + st /\\ st' = 0 /\\ sub' = <<>>",
      replace: "/\\ wire' = wire \\o sub /\\ acc' = acc + st /\\ st' = 0 /\\ sub' = sub", theorem: "StepB" },
    // statement edits: a count of the queue too; a count one high; an index
    // one high; a queue from entry 1; no empty sub between flushes
    { name: "binding-count-queue", file: proof,
      find: "NSub == Len(RIds(wire \\o sub))", replace: "NSub == Len(RIds(wire \\o sub \\o rq))", theorem: "QueueB" },
    { name: "binding-count-plus-one", file: proof,
      find: "NSub == Len(RIds(wire \\o sub))", replace: "NSub == Len(RIds(wire \\o sub)) + 1", theorem: "InitB" },
    { name: "binding-index-shift", file: proof,
      find: "PROVE n = NSub", replace: "PROVE n = NSub + 1", theorem: "SubmittedIndex" },
    { name: "binding-queue-from-one", file: proof,
      find: "  /\\ RqOK(rq, NSub, reg)\n", replace: "  /\\ RqOK(rq, 0, reg)\n", theorem: "StepB" },
    { name: "binding-no-idle-empty", file: proof,
      find: "  /\\ Idle => sub = <<>>\n", replace: "", theorem: "StepB" },
    // dependence edits: the proof without TransportStep or without the count
    // of an appended chunk
    { name: "binding-without-transport-step", file: proof,
      find: "<1>3 TR!TOK(sub, NSub)' BY <1>1, <1>2, TR!TransportStep DEF BInv\n<1> QED BY <1>1, <1>2, <1>3 DEF BInv\n",
      replace: "<1>3 TR!TOK(sub, NSub)' BY <1>1, <1>2 DEF BInv\n<1> QED BY <1>1, <1>2, <1>3 DEF BInv\n", theorem: "KeepB" },
    { name: "binding-without-count-append", file: proof,
      find: "  <2>5 NSub' = NSub BY <1>0, <2>2, <2>4, RCountAppend DEF NSub",
      replace: "  <2>5 NSub' = NSub BY <1>0, <2>2, <2>4 DEF NSub", theorem: "StepB" },
  ],
};
