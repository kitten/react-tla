const laws = 'FlightSurplusClientLaws.tla';
const premise = 'FlightSurplusClientProof.tla';
const client = 'FlightSurplusClient.tla';
const next = 'FlightSurplusNext.tla';
const nextProof = 'FlightSurplusNextProof.tla';
const instance = [
  'SNP == INSTANCE FlightSurplusNextProof WITH',
  '        buf <- SBuf, wi <- qwi, cr <- qcr, closed <- qlatch, rows <- SRows, uSt <- SUSt,',
  '        sites <- qsites, objs <- qobjs, wake <- qwake, bump <- qbump, uObj <- qwobj',
].join('\n');
// LLP 0176 B5. The two imported theorems must be the checked goals of their
// own entries. Each control edits the step once and must make it fail.
export default {
  module: laws,
  instances: ['FlightSurplusNextProof'],
  deps: [
    { file: premise, extends: 'EXTENDS FlightSurplusClient, TLAPS' },
    { file: client, extends: 'EXTENDS Integers, Sequences', instances: ['FlightSurplusNext'] },
    { file: nextProof, extends: 'EXTENDS FlightSurplusNext, TLAPS' },
    { file: next, extends: 'EXTENDS Integers, Sequences', assumption: "ASSUME SurplusConsts == M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {\"none\", \"plain\", \"ref\", \"text\"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN" },
  ],
  extends: 'EXTENDS FlightSurplusClientProof',
  goal: 'THEOREM ClientLaws == ASSUME ClientConsts PROVE CSpec => []SNP!ProvedLaws',
  laws: instance,
  uses: [
    { file: premise, goal: 'THEOREM ClientRefines == ASSUME ClientConsts PROVE CSpec => SN!Spec' },
    { file: nextProof, goal: 'THEOREM SafetyAlways == Spec => []ProvedLaws' },
  ],
  premises: [
    { file: premise, text: 'ClientConsts ==\n  M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {"none", "plain", "ref", "text"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN\n' },
    { file: client, text: instance.replace('SNP == INSTANCE FlightSurplusNextProof', 'SN == INSTANCE FlightSurplusNext') },
    { file: nextProof, text: [
      'ProvedLaws ==',
      '  /\\ CursorLaw /\\ SharpCursor /\\ SurplusSplit /\\ OutcomeLaw /\\ OnlyTerminalReadsWriter',
      '  /\\ DistinctSites /\\ WriterObject /\\ WriteOnce /\\ WakeReady /\\ CloseMicrostep\n',
    ].join('\n') },
  ],
  mutants: [
    { name: 'laws-without-consts', file: laws,
      find: 'BY <1>1, SNP!SafetyAlways', replace: 'BY SNP!SafetyAlways', theorem: 'ClientLaws' },
    { name: 'laws-without-refinement', file: laws,
      find: '<1>3 CSpec => SN!Spec BY ClientRefines', replace: '<1>3 CSpec => SN!Spec OBVIOUS', theorem: 'ClientLaws' },
    { name: 'laws-other-substitution', file: laws,
      find: 'rows <- SRows', replace: 'rows <- qcr', theorem: 'ClientLaws' },
    { name: 'laws-stronger-goal', file: laws,
      find: 'PROVE CSpec => []SNP!ProvedLaws', replace: 'PROVE CSpec => [](SNP!ProvedLaws /\\ qwi = 0)',
      theorem: 'ClientLaws' },
  ],
};
