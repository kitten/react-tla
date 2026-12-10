import { readFileSync } from 'node:fs';
import binding from './transport-binding.proofs.mjs';
import jobs from './yield-jobs.proofs.mjs';

const proof = 'FlightSurplusTextProjectionProof.tla';
const bindingProof = binding.module;
const demand = 'FlightRecordReturnDemand.tla';
const relation = 'FlightSurplusRecordRelation.tla';
const text = 'FlightSurplusTextReturn.tla';
const goal = 'THEOREM TextBinding == CSpec => /\\ [](TR!TOK(sub, NSub))';
const laws = '\\* Project both live step relations onto the B9 transport core.\n';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read(proof);
const countAssumption = 'ASSUME NReg = QNReg /\\ RPair = QRPair\n';
// The slice copies complete spans, ending immediately before the next
// declaration. Guard that boundary in the live source as well.
const spans = [
  [demand, 'CONSTANTS\n', 'U =='],
  [demand, 'U ==', '\\* Every job'],
  [demand, '\\* Every job', 'RObj =='],
  [demand, 'RObj ==', '\nCONSTANT Calls'],
  [relation, 'VARIABLES qbuf', '\\* The writer kind'],
  [text, '\\* The writer kind', laws],
];
function wholeLive(file, declaration, start) {
  const parts = read(file).split(declaration);
  if (parts.length !== 2 || !parts[0].endsWith('\n') || /^[ \t]/.test(parts[1])) {
    throw new Error(`${proof}: expected whole live declarations at ${start} in ${file}`);
  }
  return { file, text: declaration };
}
const pins = spans.map(([file, start, end]) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  if (from < 0 || to < 0) throw new Error(`${proof}: missing slice boundary at ${start} or ${end}`);
  return wholeLive(file, source.slice(from, to).trimEnd() + '\n', start);
});

export default {
  module: proof,
  extends: 'EXTENDS FlightTransportBindingProof, FlightYieldJobs',
  instances: ['FlightSurplusEntryRows', 'FlightSurplusClient'],
  deps: [
    { file: bindingProof, extends: binding.extends, instances: binding.instances },
    ...binding.deps,
    ...jobs.deps,
    { file: 'FlightSurplusEntryRows.tla', extends: 'EXTENDS Naturals, FiniteSets', instances: ['FlightItemLayout'] },
    { file: 'FlightItemLayout.tla', extends: 'EXTENDS Naturals' },
    { file: 'FlightSurplusClient.tla', extends: 'EXTENDS Integers, Sequences', instances: ['FlightSurplusNext'] },
    { file: 'FlightSurplusNext.tla', extends: 'EXTENDS Integers, Sequences', assumption: [
      'ASSUME SurplusConsts == M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {"none", "plain", "ref", "text"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN',
    ] },
  ],
  goal,
  laws,
  uses: [{ file: bindingProof, goal: binding.goal }],
  premises: [
    ...binding.premises,
    ...pins.map(({ text }) => ({ file: proof, text })),
    { file: proof, text: 'THEOREM DemandInit == DInit => Init\n' },
    { file: proof, text: 'THEOREM DemandStep == DNext => [Next]_vars\n' },
    { file: proof, text: 'THEOREM TextCore == CSpec => Spec\n' },
    { file: proof, text: 'THEOREM LiveDone == ASSUME NReg = QNReg /\\ RPair = QRPair PROVE NReg = ER!Done\n' },
    { file: proof, text: 'THEOREM LiveUnits == \\A k \\in Nat : Len(Chunks(k)) \\in Nat\n' },
    { file: proof, text: `${goal}\n                                /\\ [][TR!TStep(sub, sub', NSub, NSub')]_vars\n` },
  ],
  live: [
    ...binding.live,
    ...pins,
    { file: demand, text: 'EXTENDS FlightIteratorHintsFlush, FlightYieldJobs\n' },
    wholeLive(demand, countAssumption, 'ASSUME NReg'),
    { file: 'FlightRecordReturnSplitDemand.tla', text: 'EXTENDS FlightRecordReturnDemand\n' },
    { file: 'FlightRecordReturnSplitRelation.tla', text: 'EXTENDS FlightRecordReturnSplitDemand\n' },
    { file: relation, text: 'EXTENDS FlightRecordReturnSplitRelation\n' },
    { file: relation, text: 'CONSTANT Calls \\* bound on the next() calls of the program\n' },
    { file: text, text: 'EXTENDS FlightSurplusRecordRelation\n' },
  ],
  mutants: [
    { name: 'text-projection-no-init', file: proof, find: '  /\\ Init\n',
      replace: '  /\\ TRUE\n', theorem: 'DemandInit' },
    { name: 'text-projection-no-job-next', file: proof, find: 'JobNext == Next /\\',
      replace: 'JobNext == TRUE /\\', theorem: 'DemandStep' },
    { name: 'text-projection-consume-unframed', file: proof, find: '(Consume /\\ UNCHANGED vars)',
      replace: 'Consume', theorem: 'DemandStep' },
    { name: 'text-projection-surplus-unframed', file: proof, find: '(SC!ClientNext /\\ UNCHANGED dvars)',
      replace: 'SC!ClientNext', theorem: 'TextStep' },
    { name: 'text-projection-stutter-unframed', file: proof, find: 'zvars == <<dvars, qvars>>',
      replace: 'zvars == qvars', theorem: 'TextCore' },
    { name: 'text-projection-without-binding', file: proof, find: 'BY TextCore, LiveBinding',
      replace: 'BY TextCore', theorem: 'TextBinding' },
    { name: 'text-projection-wrong-count', file: proof, find: 'QNReg == Done',
      replace: 'QNReg == Done + 1', theorem: 'LiveDone' },
    { name: 'text-projection-wrong-units', file: proof, find: 'Len(Chunks(k)) \\in Nat\n<1> SUFFICES',
      replace: 'Len(Chunks(k)) = 1\n<1> SUFFICES', theorem: 'LiveUnits' },
  ],
};
