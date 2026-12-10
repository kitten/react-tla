import join from './surplus-live-join.proofs.mjs';
import projection from './surplus-text-projection.proofs.mjs';
import jobs from './yield-jobs.proofs.mjs';

const proof = 'FlightSurplusTextJoinProof.tla';
const goal = 'THEOREM TextJoined == ASSUME RetText /\\ RetP = 1, Calls \\in Nat,';
const dependencies = [join, projection, jobs];
const deps = [...new Map(dependencies.flatMap((entry) => [
  { file: entry.module, extends: entry.extends, instances: entry.instances },
  ...entry.deps,
]).map((dep) => [dep.file, dep])).values()];

export default {
  module: proof,
  extends: 'EXTENDS FlightSurplusTextProjectionProof',
  instances: ['FlightSurplusLiveJoinProof', 'FlightYieldJobsProof'],
  deps,
  goal,
  laws: '\\* The proposed producer state uses the live entry table and client feed.\nTextInv == J!InvOf(SubSeq(CRowF, 1, NSub), J!ItAt(NSub),\n                  J!WdAt(NSub), J!DnAt(NSub), CRows(dec))\n',
  uses: dependencies.map(({ module, goal }) => ({ file: module, goal })),
  premises: [
    ...dependencies.flatMap(({ premises }) => premises),
    { file: jobs.module, text: `${jobs.laws}\n${jobs.goal}\n` },
    { file: proof, text: `${goal}
                            NReg = QNReg /\\ RPair = QRPair,
                            NRoot = 2
  PROVE CSpec => []TextInv
` },
  ],
  live: [
    ...dependencies.flatMap(({ live }) => live),
    { file: 'FlightRecordReturnDemand.tla', text: 'ASSUME NRoot = 2\n' },
    { file: 'FlightSurplusRecordRelation.tla', text: 'ASSUME Calls \\in Nat /\\ Want = 0\n' },
    { file: 'FlightSurplusTextReturn.tla', text: 'ASSUME RetText /\\ RetP = 1\n' },
  ],
  mutants: [
    { name: 'producer-join-ref-always-reads-definitions', file: proof,
      find: 'RefHasDefs <- (RetP # 0)', replace: 'RefHasDefs <- TRUE', theorem: 'ProducerJoined' },
    { name: 'text-join-no-count-identity', file: proof,
      find: 'NReg = QNReg /\\ RPair = QRPair, NRoot = 2\n  PROVE J!WriterConsts /\\ (Spec => [](/\\ TextInv /\\ Done \\in Nat /\\ reg',
      replace: 'NRoot = 2\n  PROVE J!WriterConsts /\\ (Spec => [](/\\ TextInv /\\ Done \\in Nat /\\ reg', theorem: 'ProducerJoined' },
    { name: 'text-join-wrong-root-count', file: proof,
      find: 'NRoot = 2\n  PROVE J!WriterConsts /\\ (Spec => [](/\\ TextInv /\\ Done \\in Nat /\\ reg',
      replace: 'NRoot = 0\n  PROVE J!WriterConsts /\\ (Spec => [](/\\ TextInv /\\ Done \\in Nat /\\ reg', theorem: 'ProducerJoined' },
    { name: 'text-join-no-call-bound', file: proof,
      find: 'RetText /\\ RetP = 1, Calls \\in Nat,',
      replace: 'RetText /\\ RetP = 1,', theorem: 'TextJoined' },
    { name: 'text-join-without-live-units', file: proof,
      find: ', LiveUnits DEF J!LiveRowConsts',
      replace: ' DEF J!LiveRowConsts', theorem: 'ProducerJoined' },
    { name: 'text-join-without-projection', file: proof,
      find: 'BY CoreJoined, TextCore', replace: 'BY CoreJoined', theorem: 'TextJoined' },
    { name: 'text-join-without-live-join', file: proof,
      find: ', J!LiveJoined\n', replace: '\n', theorem: 'ProducerJoined' },
    { name: 'text-join-prefix-shift', file: proof,
      find: 'TextInv == J!InvOf(SubSeq(CRowF, 1, NSub),',
      replace: 'TextInv == J!InvOf(SubSeq(CRowF, 1, NSub + 1),', theorem: 'ProducerJoined' },
  ],
};
