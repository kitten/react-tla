import { readFileSync } from 'node:fs';
import transport from './entry-transport.proofs.mjs';

const proof = 'FlightSubmittedBoundProof.tla';
const core = 'FlightIteratorFlushCore.tla';
const transportFile = 'FlightEntryTransport.tla';
const live = 'FlightIteratorHintsFlush.tla';
const coreExtends = 'EXTENDS Naturals, Sequences, FiniteSets';
// LLP 0176 B8. FlightIteratorHintsFlush does not load in the prover. Every
// paragraph of FlightIteratorFlushCore after its EXTENDS line is pinned by
// text to the live module, so the core steps are the live steps up to Spec.
const coreSource = readFileSync(new URL(core, import.meta.url), 'utf8');
const coreBody = coreSource.split(`${coreExtends}\n`)[1].split(/\n=+\n/)[0];
const paragraphs = coreBody.split('\n\n').filter((text) => text.trim()).map((text) => `${text.trim()}\n`);
// Each paragraph starts a live line, and the live line after it is not an
// indented continuation of its last definition.
const liveSource = readFileSync(new URL(live, import.meta.url), 'utf8');
for (const text of paragraphs) {
  const [before, after] = liveSource.split(text);
  if (before === undefined || after === undefined || !before.endsWith('\n') || /^[ \t]/.test(after)) {
    throw new Error(`${core}: a paragraph is not a whole live paragraph`);
  }
}
export default {
  module: proof,
  instances: ['FlightEntryTransport'],
  deps: [
    { file: core, extends: coreExtends },
    { file: transportFile, extends: transport.deps[0].extends },
  ],
  extends: 'EXTENDS FlightIteratorFlushCore, TLAPS',
  goal: 'THEOREM BoundAlways == ASSUME RegHyp PROVE Spec => []QInv',
  laws: "\\* The submitted bound: reg is at most NReg, and no regular entry submitted\n\\* or queued has an ID above reg.\nQInv ==\n  /\\ reg \\in 0 .. NReg /\\ pc \\in Nat /\\ hq \\in Seq(Nat)\n  /\\ rq \\in Seq(QChunk) /\\ sub \\in Seq(QChunk) /\\ wire \\in Seq(QChunk)\n  /\\ PairsOK(rq) /\\ TR!Bound(rq, reg) /\\ TR!Bound(wire \\o sub, reg)\n",
  premises: [
    { file: proof, text: "TR == INSTANCE FlightEntryTransport\n\n\\* The first assumption of the live module, as a hypothesis.\nRegHyp == NReg \\in Nat /\\ NReg >= 1 /\\ NRoot \\in 1 .. NReg\n" },
    { file: proof, text: "THEOREM SubmittedBound == ASSUME RegHyp, QInv, NEW n, TR!TOK(sub, n)\n  PROVE n <= reg /\\ reg <= NReg\n" },
    ...transport.premises,
    ...paragraphs.map((text) => ({ file: core, text })),
  ],
  live: [
    { file: live, text: 'ASSUME NReg \\in Nat /\\ NReg >= 1 /\\ NRoot \\in 1 .. NReg\n' },
    { file: live, text: `${coreExtends}\n` },
    ...paragraphs.map((text) => ({ file: live, text })),
  ],
  mutants: [
    // live step edits: a push past NReg; a root row past NRoot; the next
    // entry with a skipped ID; a hint chunk as a regular row; a pair split
    { name: "bound-push-past-nreg", file: core,
      find: "NRoot <= reg /\\ reg < NReg", replace: "NRoot <= reg", theorem: "StepQ" },
    { name: "bound-root-past-nroot", file: core,
      find: "/\\ rendering /\\ reg < NRoot", replace: "/\\ rendering /\\ reg <= NRoot", theorem: "StepQ" },
    { name: "bound-skip-id", file: core,
      find: "rq' = rq \\o Chunks(reg + 1)", replace: "rq' = rq \\o Chunks(reg + 2)", theorem: "StepQ" },
    { name: "bound-hint-as-row", file: core,
      find: 'Entry(<<<<"H", Head(hq)>>>>, "reg")', replace: 'Entry(<<<<"R", Head(hq)>>>>, "reg")', theorem: "StepQ" },
    { name: "bound-pair-split", file: core,
      find: 'Width == IF Head(rq)[1] = "P" THEN 2 ELSE 1', replace: 'Width == 1', theorem: "StepQ" },
    // hypothesis and statement edits: no NRoot bound; every queued entry
    // submitted; the transport without its last regular ID
    { name: "bound-no-root-hypothesis", file: proof,
      find: "RegHyp == NReg \\in Nat /\\ NReg >= 1 /\\ NRoot \\in 1 .. NReg",
      replace: "RegHyp == NReg \\in Nat /\\ NReg >= 1", theorem: "StepQ" },
    { name: "bound-all-submitted", file: proof,
      find: "PROVE n <= reg /\\ reg <= NReg", replace: "PROVE n = reg /\\ reg <= NReg", theorem: "SubmittedBound" },
    { name: "bound-no-last-id", file: transportFile,
      find: "/\\ Last(wire \\o s, Len(wire \\o s), n) /\\ Bound(wire \\o s, n)",
      replace: "/\\ Bound(wire \\o s, n)", theorem: "SubmittedBound" },
  ],
};
