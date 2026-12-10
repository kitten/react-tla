import liveRow from './surplus-live-row.proofs.mjs';
import transport from './entry-transport.proofs.mjs';
import bound from './submitted-bound.proofs.mjs';

const proof = 'FlightSurplusDispatchBridgeProof.tla';
const liveRowProof = 'FlightSurplusLiveRowProof.tla';
const transportProof = 'FlightEntryTransportProof.tla';
const boundProof = 'FlightSubmittedBoundProof.tla';
// LLP 0176 B8. Bridge joins LiveWord of B6 and Dispatched of B7, and Joined
// adds SubmittedBound. LiveWord, Dispatched and SubmittedBound are not the
// goals of their own entries, so their statements are pinned by text; the
// full run checks those modules in their own entries. The premises and live
// pins of those entries are pinned again here.
const dispatched = "THEOREM Dispatched == ASSUME NEW s, NEW n, TOK(s, n), NEW F(_)\n  PROVE /\\ Len(dec) <= n\n        /\\ [j \\in 1 .. Len(dec) |-> F(dec[j])] = SubSeq([k \\in 1 .. n |-> F(k)], 1, Len(dec))\n";
export default {
  module: proof,
  instances: ['FlightEntryTransportProof', 'FlightSubmittedBoundProof'],
  deps: [
    { file: liveRowProof, extends: liveRow.extends, instances: liveRow.instances },
    ...liveRow.deps,
    { file: transportProof, extends: transport.extends },
    ...transport.deps,
    { file: boundProof, extends: bound.extends, instances: bound.instances },
    ...bound.deps.filter(({ file }) => file !== transport.deps[0].file),
  ],
  extends: 'EXTENDS FlightSurplusLiveRowProof',
  goal: "THEOREM Bridge == ASSUME LiveRowConsts, NEW s, NEW n, TR!TOK(s, n), n <= ER!Done",
  laws: "\\* The live entry word, and the rows of the decoded entry IDs.\nLW == [k \\in 1 .. ER!Done |-> ER!EntryRow(k)]\nDRows == [j \\in 1 .. Len(dec) |-> ER!EntryRow(dec[j])]\n",
  uses: [
    { file: liveRowProof, goal: liveRow.goal },
    { file: transportProof, goal: transport.goal },
    { file: boundProof, goal: bound.goal },
  ],
  premises: [
    { file: proof, text: "TR == INSTANCE FlightEntryTransportProof\nBP == INSTANCE FlightSubmittedBoundProof\n" },
    { file: proof, text: "THEOREM Joined == ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done\n  PROVE BP!Spec => [](\\A n : TR!TOK(sub, n) =>\n                        InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows))\n" },
    { file: proof, text: "  PROVE /\\ WriterConsts /\\ Len(dec) <= n\n        /\\ DRows = SubSeq(LW, 1, Len(dec))\n        /\\ InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows)\n" },
    { file: transportProof, text: dispatched },
    ...liveRow.premises,
    ...transport.premises,
    ...bound.premises,
  ],
  live: [...liveRow.live, ...transport.live, ...bound.live],
  mutants: [
    // premise edits: no submitted bound; no live row hypotheses; only the
    // read point of the transport
    { name: "bridge-no-submitted-bound", file: proof,
      find: "TR!TOK(s, n), n <= ER!Done", replace: "TR!TOK(s, n)", theorem: "Bridge" },
    { name: "bridge-no-live-hypotheses", file: proof,
      find: "ASSUME LiveRowConsts, NEW s", replace: "ASSUME NEW s", theorem: "Bridge" },
    { name: "bridge-read-point-only", file: proof,
      find: "TR!TOK(s, n), n <= ER!Done", replace: "TR!ReadOK, n <= ER!Done", theorem: "Bridge" },
    // statement edits: the rows of the next IDs; every submitted entry read;
    // a prefix past the end of the word
    { name: "bridge-row-shift", file: proof,
      find: "ER!EntryRow(dec[j])]", replace: "ER!EntryRow(dec[j] + 1)]", theorem: "Bridge" },
    { name: "bridge-all-read", file: proof,
      find: "PROVE /\\ WriterConsts /\\ Len(dec) <= n", replace: "PROVE /\\ WriterConsts /\\ Len(dec) = n", theorem: "Bridge" },
    { name: "bridge-prefix-past-end", file: proof,
      find: "NEW m \\in 0 .. d", replace: "NEW m \\in Nat", theorem: "PrefixOf" },
    // dependence edits: the proof without Dispatched or without LiveWord
    { name: "bridge-without-dispatched", file: proof,
      find: "BY TR!Dispatched DEF DRows", replace: "BY DEF DRows", theorem: "Bridge" },
    { name: "bridge-without-live-word", file: proof,
      find: "BY <1>1, LiveWord DEF LW", replace: "BY <1>1 DEF LW", theorem: "Bridge" },
    // joined edits: no NReg = Done; NReg one past Done; the proof without
    // SubmittedBound
    { name: "joined-no-done-bound", file: proof,
      find: "ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done", replace: "ASSUME LiveRowConsts, BP!RegHyp", theorem: "Joined" },
    { name: "joined-nreg-past-done", file: proof,
      find: "ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done", replace: "ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done + 1", theorem: "Joined" },
    { name: "joined-without-bound", file: proof,
      find: "BY SameTOK, BP!SubmittedBound", replace: "BY SameTOK", theorem: "Joined" },
  ],
};
