import join from './surplus-record-join.proofs.mjs';
import client from './surplus-client.proofs.mjs';
import laws from './surplus-client-laws.proofs.mjs';
import word from './surplus-word.proofs.mjs';

const module = 'FlightSurplusRecordClientProof.tla';
const live = 'FlightSurplusRecordReturn.tla';
const goal = String.raw`THEOREM RecordClientLaws == ASSUME RecordClientHyp PROVE RecordSpec => RC!SN!Spec /\ []MappedLaws`;
const instance = `CP == INSTANCE FlightSurplusClientLaws WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "ref", RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness
`;
const hypotheses = String.raw`RecordClientHyp ==
  /\ ~RetText /\ RetP \in Nat \ {0} /\ Calls \in Nat /\ Want = 0
  /\ NReg = QNReg /\ RPair = QRPair /\ NRoot = 2
`;
const mappedLaws = String.raw`MappedLaws ==
  /\ RC!SN!CursorLaw /\ RC!SN!SharpCursor /\ RC!SN!SurplusSplit /\ RC!SN!OutcomeLaw
  /\ RC!SN!OnlyTerminalReadsWriter /\ RC!SN!DistinctSites /\ RC!SN!WriterObject
  /\ RC!SN!WriteOnce
  /\ RC!SN!WakeReady /\ RC!SN!CloseMicrostep`;

export default {
  module,
  // tla-ts 0.0.20 fingerprints the full nested proof context recursively.
  stackKiB: 4096,
  extends: 'EXTENDS FlightSurplusRecordJoinProof',
  instances: ['FlightSurplusClientLaws'],
  deps: [
    { file: join.module, extends: join.extends, instances: join.instances },
    ...join.deps,
    { file: laws.module, extends: laws.extends, instances: laws.instances },
    { file: 'FlightSurplusNextProof.tla', extends: 'EXTENDS FlightSurplusNext, TLAPS' },
  ],
  goal,
  laws: String.raw`\* the dispatch can only be a Read, so the lift supplies Idle.`,
  uses: [join, client, laws, word].map(({ module: file, goal }) => ({ file, goal })),
  premises: [
    ...join.premises, ...client.premises, ...laws.premises, ...word.premises,
    { file: module, text: instance },
    { file: module, text: hypotheses },
    { file: module, text: mappedLaws + '\n' },
    { file: client.module, text: client.laws },
    { file: laws.module, text: laws.laws },
  ],
  live: [
    ...join.live,
    { file: live, text: 'SurplusRefines == SC!SN!Spec\n' },
    { file: live, text: mappedLaws.replaceAll('RC!', 'SC!') + '\n' },
  ],
  mutants: [
    { name: 'record-client-bypass-certificate', file: module,
      find: 'BY <1>6, J!DispatchNext DEF', replace: 'BY <1>6 DEF', theorem: 'RecordDispatchInput' },
    { name: 'record-client-no-post-prefix', file: module,
      find: "THEOREM RecordDispatchInput == ASSUME RecordClientHyp, TextInv, TextInv',",
      replace: 'THEOREM RecordDispatchInput == ASSUME RecordClientHyp, TextInv,',
      theorem: 'RecordDispatchInput' },
    { name: 'record-client-read-during-wake', file: join.module,
      find: String.raw` /\ (rd' # rd => RC!Idle)`, replace: '', theorem: 'RecordDispatchInput' },
    { name: 'record-client-no-audited-join', file: module,
      find: 'BY RecordJoined, PTL DEF RecordClientHyp',
      replace: 'BY DEF RecordClientHyp', theorem: 'RecordClientSpec' },
    { name: 'record-client-zero-width', file: module,
      find: String.raw`RetP \in Nat \ {0}`, replace: String.raw`RetP \in Nat`, theorem: 'RecordClientSpec' },
    { name: 'record-client-no-b5', file: module,
      find: ', CP!ClientLaws', replace: '', theorem: 'RecordClientLaws' },
    { name: 'record-client-writer-as-text', file: module,
      find: 'Ret <- "ref"', replace: 'Ret <- "text"', theorem: 'SameImage' },
  ],
};
