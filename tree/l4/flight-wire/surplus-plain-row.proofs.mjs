import { readFileSync } from 'node:fs';
import jobs from './yield-jobs.proofs.mjs';
import liveRow from './surplus-live-row.proofs.mjs';

const proof = 'FlightSurplusPlainRowProof.tla';
const demand = 'FlightReturnDemand.tla';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read(proof);
const goal = 'THEOREM PlainWord == ASSUME K \\in Nat PROVE /\\ LR!WriterConsts';
const laws = '\\* LiveWord uses only explicit word arguments. The state substitutions are\n'
  + '\\* unused by its statement or premises.\n';
const span = (first, next) => source.slice(source.indexOf(first), source.indexOf(next));
const layout = span('\nStream ==', '\n\nDefId(k) ==').trimEnd();
const row = span('\nDefId(k) ==', laws).trimEnd();
const chunks = span('\nChunks(k) ==', '\n\nStream ==');
const correspondence = 'THEOREM PlainRows == /\\ Done = LR!ER!Done\n'
  + '                     /\\ \\A k \\in 1 .. Done : CRow(k) = LR!ER!EntryRow(k)\n';
const prefix = `${goal}
  /\\ \\A n \\in 0 .. Done :
       LR!InvOf(SubSeq(CRows([k \\in 1 .. Done |-> k]), 1, n),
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
  laws: span(laws, '\nTHEOREM LiveWidths'),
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
    { file: demand, text: '\nEXTENDS FlightIteratorHintsFlush, FlightYieldJobs\n' },
    { file: demand, text: `${layout}\nSpans ==` },
    { file: demand, text: `\nU == 2 + PTotal${row}\n\nVARIABLES\n` },
    { file: 'FlightIteratorHintsFlush.tla', text: `${chunks}\nRECURSIVE Word(_)\n` },
  ],
  mutants: [
    { name: 'plain-row-definition-id-shift', file: proof,
      find: 'DefId(k) == 1 + Cardinality', replace: 'DefId(k) == 2 + Cardinality', theorem: 'SameDef' },
    { name: 'plain-row-owner-loses-definitions', file: proof,
      find: 'Row(Stream, "Y", {DefId(m) : m \\in EStart(ItemOf(k)) .. k - 1},',
      replace: 'Row(Stream, "Y", {},', theorem: 'PlainRows' },
    { name: 'plain-row-close-loses-writer', file: proof,
      find: 'Row(Stream, "C", {U}, NItems + 1, 1)',
      replace: 'Row(Stream, "C", {}, NItems + 1, 1)', theorem: 'PlainRows' },
    { name: 'plain-row-feed-shift', file: proof,
      find: 'CRow(s[j])', replace: 'CRow(s[j] + 1)', theorem: 'PlainWord' },
    { name: 'plain-row-without-live-word', file: proof,
      find: 'BY <1>2, <1>3, LR!LiveWord', replace: 'BY <1>2, <1>3', theorem: 'PlainWord' },
  ],
};
