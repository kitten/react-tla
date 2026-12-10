import join from './surplus-plain-composition.proofs.mjs';
import client from './surplus-client.proofs.mjs';
import laws from './surplus-client-laws.proofs.mjs';
import word from './surplus-word.proofs.mjs';

const module = 'FlightSurplusPlainClientProof.tla';
const live = 'FlightSurplusReturn.tla';
const goal = String.raw`THEOREM PlainClientLaws == ASSUME PlainClientHyp PROVE CSpec => SC!SN!Spec /\ []MappedLaws`;
const instance = `CP == INSTANCE FlightSurplusClientLaws WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "plain", RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness
`;
const hypotheses = String.raw`PlainClientHyp ==
  /\ Calls \in Nat /\ Want = 0 /\ NRoot = 2
  /\ NReg = RetNReg /\ RPair = RetRPair
`;
const mappedLaws = String.raw`MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep`;

export default {
  module,
  extends: 'EXTENDS FlightSurplusPlainCompositionProof',
  instances: ['FlightSurplusClientLaws'],
  deps: [
    { file: join.module, extends: join.extends, instances: join.instances },
    ...join.deps,
    ...[client, laws, word].flatMap((entry) => [
      { file: entry.module, extends: entry.extends, instances: entry.instances },
      ...entry.deps,
    ]).filter((dep, i, all) =>
      !join.deps.some(({ file }) => file === dep.file)
      && all.findIndex(({ file }) => file === dep.file) === i),
  ],
  goal,
  laws: String.raw`\* The exact input branch of the live product, at a dispatch.`,
  uses: [join, client, laws, word].map(({ module: file, goal }) => ({ file, goal })),
  premises: [
    ...join.premises, ...client.premises, ...laws.premises, ...word.premises,
    { file: module, text: instance },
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
    { name: 'plain-client-bypass-certificate', file: module,
      find: 'BY <2>1, <2>2, <1>5 DEF PR!LR!Cert, r',
      replace: 'BY <2>2, <1>5 DEF r', theorem: 'PlainDispatchInput' },
    { name: 'plain-client-no-post-prefix', file: module,
      find: "THEOREM PlainDispatchInput == ASSUME PlainInv, PlainInv',",
      replace: 'THEOREM PlainDispatchInput == ASSUME PlainInv,',
      theorem: 'PlainDispatchInput' },
    { name: 'plain-client-read-during-wake', file: join.module,
      find: String.raw` /\ (rd' # rd => SC!Idle)`,
      replace: '', theorem: 'PlainDispatchInput' },
    { name: 'plain-client-no-audited-join', file: module,
      find: 'BY PlainJoined DEF PlainClientHyp',
      replace: 'BY DEF PlainClientHyp', theorem: 'PlainClientSpec' },
    { name: 'plain-client-no-b5', file: module,
      find: ', CP!ClientLaws', replace: '', theorem: 'PlainClientLaws' },
  ],
};
