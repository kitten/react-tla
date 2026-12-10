import { readFileSync } from 'node:fs';
import text from './surplus-text-join.proofs.mjs';

const proof = 'FlightSurplusRecordJoinProof.tla';
const live = 'FlightSurplusRecordReturn.tla';
const goal = 'THEOREM RecordJoined == ASSUME ~RetText, RetP \\in Nat \\ {0}, Calls \\in Nat,';
const laws = '\\* Project initialization, steps and stutters of the pinned ref product.\n';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
// Match the whole product span to the checked slice, modulo local names.
const product = read(live);
const start = product.indexOf('\\* The witness that ExcludeWitness');
const end = product.indexOf('(* Under the mapping');
if (start < 0 || end < start) throw new Error('Missing record product boundary');
const productSpan = product.slice(start, end).trimEnd() + '\n';
const slice = productSpan.slice(productSpan.indexOf('SC =='))
  .replace(/\b(SC|CInit|CLift|CNext|CSpec)\b/g, (name) => ({
    SC: 'RC', CInit: 'RecordInit', CLift: 'RecordLift', CNext: 'RecordNext', CSpec: 'RecordSpec',
  })[name]);
export default {
  module: proof,
  extends: 'EXTENDS FlightSurplusTextJoinProof',
  instances: ['FlightSurplusClient'],
  deps: [{ file: text.module, extends: text.extends, instances: text.instances }, ...text.deps],
  goal,
  laws,
  uses: [{ file: text.module, goal: text.goal }, ...text.uses],
  premises: [
    ...text.premises,
    { file: text.module, text: 'THEOREM CoreJoined == ASSUME RetP \\in Nat \\ {0}, Calls \\in Nat,\n'
      + '                           NReg = QNReg /\\ RPair = QRPair, NRoot = 2\n'
      + '  PROVE Spec => [](TextInv /\\ Done \\in Nat /\\ NSub \\in 0 .. Done)\n' },
    { file: proof, text: slice },
    { file: proof, text: `THEOREM ScalarJoined == ASSUME ~RetText, RetP = 0, Calls \\in Nat,
                              NReg = QNReg /\\ RPair = QRPair, NRoot = 2
  PROVE J!WriterConsts /\\ (DSpec => [](/\\ TextInv
                    /\\ J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>)
                    /\\ SubSeq(Authored, 1, NSub) = CRows(RIds(wire \\o sub))))
` },
    { file: 'FlightSurplusTextProjectionProof.tla', text: 'CWitness == "off"\n' },
    { file: proof, text: goal + '\n'
      + '                              NReg = QNReg /\\ RPair = QRPair, NRoot = 2\n'
      + '  PROVE RecordSpec => [](TextInv /\\ SubSeq(CRowF, 1, NSub) = CRows(RIds(wire \\o sub)))\n' },
  ],
  live: [
    ...text.live.filter(({ file }) => file !== 'FlightSurplusTextReturn.tla'),
    { file: live, text: productSpan },
    { file: live, text: 'CWitness == "off"\n' },
    { file: live, text: 'EXTENDS FlightSurplusRecordRelation\n' },
    { file: live, text: 'ASSUME ~RetText /\\ RetP >= 1\n' },
    { file: 'FlightRecordReturnDemand.tla', text: 'ASSUME Want \\in 0 .. NItems + 1 /\\ RetP \\in Nat /\\ RetText \\in BOOLEAN\n' },
  ],
  mutants: [
    { name: 'scalar-join-without-authored-prefix', file: proof,
      find: 'BY RecordSubmitted, AuthoredPrefix', replace: 'BY RecordSubmitted', theorem: 'ScalarJoined' },
    { name: 'scalar-join-without-demand-projection', file: proof,
      find: 'BY DemandCore, <1>a, PTL', replace: 'BY <1>a, PTL', theorem: 'ScalarJoined' },
    { name: 'record-join-unframed-client', file: proof,
      find: '(RC!ClientNext /\\ UNCHANGED dvars)', replace: 'RC!ClientNext', theorem: 'RecordCore' },
    { name: 'record-join-without-submitted-order', file: proof,
      find: 'BY RecordCore, CoreJoined, LiveSubmittedIds, RecordSubmitted, PTL',
      replace: 'BY RecordCore, CoreJoined, RecordSubmitted, PTL', theorem: 'RecordJoined' },
    { name: 'record-join-zero-width', file: proof,
      find: 'ASSUME ~RetText, RetP \\in Nat \\ {0},',
      replace: 'ASSUME ~RetText, RetP \\in Nat,', theorem: 'RecordJoined' },
  ],
};
