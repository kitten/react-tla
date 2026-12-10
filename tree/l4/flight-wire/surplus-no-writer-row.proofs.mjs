import { readFileSync } from 'node:fs';
import jobs from './yield-jobs.proofs.mjs';
import liveRow from './surplus-live-row.proofs.mjs';

const proof = 'FlightSurplusNoWriterRowProof.tla';
const blocks = 'FlightPublicationBlocks.tla';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read(proof);
const span = (first, next) => source.slice(source.indexOf(first), source.indexOf(next));
const laws = '\\* LiveWord uses only explicit word arguments.';
const goal = 'THEOREM NoWriterWord == /\\ LR!WriterConsts';
const correspondence = String.raw`THEOREM NoWriterRows == /\ JobNReg = LR!ER!Done
                        /\ \A k : CRow(k) = LR!ER!EntryRow(k)
`;
const prefix = String.raw`${goal}
  /\ \A n \in 0 .. JobNReg :
       LR!InvOf(SubSeq(CRows([k \in 1 .. JobNReg |-> k]), 1, n),
                LR!ItAt(n), LR!WdAt(n), LR!DnAt(n), <<>>)
`;

export default {
  module: proof,
  extends: 'EXTENDS FlightYieldJobsProof, Sequences, FiniteSets',
  instances: ['FlightSurplusLiveRowProof', 'FlightItemLayoutProof', 'FlightItemLayout'],
  deps: [
    { file: jobs.module, extends: jobs.extends },
    ...jobs.deps,
    { file: liveRow.module, extends: liveRow.extends, instances: liveRow.instances },
    ...liveRow.deps,
  ],
  goal,
  laws: span(laws, 'THEOREM LiveWidths'),
  uses: [
    { file: jobs.module, goal: jobs.goal },
    { file: liveRow.module, goal: liveRow.goal },
    ...liveRow.uses,
  ],
  premises: [
    ...jobs.premises,
    ...liveRow.premises,
    { file: proof, text: correspondence },
    { file: proof, text: prefix },
  ],
  live: [
    { file: blocks, text: '\nEXTENDS FlightIteratorHintsFlush, FlightYieldJobs\n' },
    { file: blocks, text: `\nASSUME NRoot = 2${span('\nStream ==', '\n\nDefIdOf(k) ==').trimEnd()}\nSpans ==` },
    { file: blocks, text: String.raw`ASSUME NReg = JobNReg /\ RPair = JobRPair
` },
    { file: blocks, text: `${span('\nDefIdOf(k) ==', '\n\n' + laws)}\n\n\\* The mapping.` },
    { file: 'FlightIteratorHintsFlush.tla', text: `${span('\nChunks(k) ==', '\n\nStream ==')}\nRECURSIVE Word(_)\n` },
  ],
  mutants: [
    { name: 'no-writer-row-terminal-start-shift', file: proof,
      find: 'JobNReg == EStart(NItems + 1)', replace: 'JobNReg == EStart(NItems + 1) + 1', theorem: 'SameBounds' },
    { name: 'no-writer-row-definition-id-shift', file: proof,
      find: 'DefIdOf(k) == 1 + Cardinality', replace: 'DefIdOf(k) == 2 + Cardinality', theorem: 'SameDef' },
    { name: 'no-writer-row-table-shift', file: proof,
      find: 'THEN CRowT[k] ELSE', replace: 'THEN CRowT[k + 1] ELSE', theorem: 'NoWriterRows' },
    { name: 'no-writer-row-bad-fallback', file: proof,
      find: 'ELSE CRowOf(k)', replace: 'ELSE CRowOf(1)', theorem: 'NoWriterRows' },
    { name: 'no-writer-row-owner-loses-definitions', file: proof,
      find: String.raw`Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1},`,
      replace: 'Row(Stream, "Y", {},', theorem: 'NoWriterRows' },
    { name: 'no-writer-row-close-has-reference', file: proof,
      find: 'Row(Stream, "C", {}, NItems + 1, 1)',
      replace: 'Row(Stream, "C", {U}, NItems + 1, 1)', theorem: 'NoWriterRows' },
    { name: 'no-writer-row-feed-shift', file: proof,
      find: 'CRow(s[j])', replace: 'CRow(s[j] + 1)', theorem: 'NoWriterWord' },
    { name: 'no-writer-row-without-live-word', file: proof,
      find: 'BY <1>2, <1>3, LR!LiveWord', replace: 'BY <1>2, <1>3', theorem: 'NoWriterWord' },
  ],
};
