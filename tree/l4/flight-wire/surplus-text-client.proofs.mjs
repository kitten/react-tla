import join from './surplus-text-join.proofs.mjs';
import projection from './surplus-text-projection.proofs.mjs';
import client from './surplus-client.proofs.mjs';
import laws from './surplus-client-laws.proofs.mjs';
import word from './surplus-word.proofs.mjs';

const module = 'FlightSurplusTextClientProof.tla';
const live = 'FlightSurplusTextReturn.tla';
const goal = String.raw`THEOREM TextClientLaws == ASSUME TextClientHyp PROVE CSpec => SC!SN!Spec /\ []MappedLaws`;
const hypotheses = String.raw`TextClientHyp ==
  /\ RetText /\ RetP = 1 /\ Calls \in Nat
  /\ NReg = QNReg /\ RPair = QRPair /\ NRoot = 2
`;
const mappedLaws = String.raw`MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep`;

export default {
  module,
  extends: 'EXTENDS FlightSurplusTextJoinProof',
  instances: ['FlightSurplusClientLaws'],
  deps: [
    { file: join.module, extends: join.extends, instances: join.instances },
    ...join.deps,
    { file: laws.module, extends: laws.extends, instances: laws.instances },
    { file: 'FlightSurplusNextProof.tla', extends: 'EXTENDS FlightSurplusNext, TLAPS' },
  ],
  goal,
  laws: String.raw`\* The exact input branch of the live product, at a dispatch.`,
  uses: [join, projection, client, laws, word].map(({ module: file, goal }) => ({ file, goal })),
  premises: [
    ...join.premises, ...client.premises, ...laws.premises, ...word.premises,
    { file: module, text: hypotheses },
    { file: module, text: mappedLaws },
    { file: client.module, text: client.laws },
    { file: laws.module, text: laws.laws },
  ],
  live: [
    ...join.live,
    { file: live, text: 'SurplusRefines == SC!SN!Spec\n' },
    { file: live, text: mappedLaws + '\n' },
  ],
  mutants: [
    { name: 'text-client-bypass-certificate', file: module,
      find: 'BY <1>6, J!DispatchNext DEF',
      replace: 'BY <1>6 DEF', theorem: 'TextDispatchInput' },
    { name: 'text-client-no-post-prefix', file: module,
      find: "THEOREM TextDispatchInput == ASSUME TextClientHyp, TextInv, TextInv',",
      replace: 'THEOREM TextDispatchInput == ASSUME TextClientHyp, TextInv,',
      theorem: 'TextDispatchInput' },
    { name: 'text-client-read-during-wake', file: projection.module,
      find: String.raw` /\ (rd' # rd => SC!Idle)`,
      replace: '', theorem: 'TextDispatchInput' },
    { name: 'text-client-no-audited-join', file: module,
      find: 'BY TextJoined DEF TextClientHyp',
      replace: 'BY DEF TextClientHyp', theorem: 'TextClientSpec' },
    { name: 'text-client-no-b5', file: module,
      find: ', CP!ClientLaws', replace: '', theorem: 'TextClientLaws' },
  ],
};
