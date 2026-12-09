const file = 'FlightSurplusNext.tla';
// LLP 0155 B13. Each mutant is a B10 fault of surplus-next.mutants.mjs,
// with the same edit of the live module, and names the step theorem that
// must fail.
export default {
  module: 'FlightSurplusNextProof.tla',
  deps: [{ file, extends: 'EXTENDS Integers, Sequences', assumption: "ASSUME SurplusConsts == M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {\"none\", \"plain\", \"ref\", \"text\"} /\\ K \\in Nat" }],
  extends: 'EXTENDS FlightSurplusNext, TLAPS',
  goal: 'THEOREM SafetyAlways == Spec => []ProvedLaws',
  laws: [
    'ProvedLaws ==',
    '  /\\ CursorLaw /\\ SharpCursor /\\ SurplusSplit /\\ OutcomeLaw /\\ OnlyTerminalReadsWriter',
    '  /\\ DistinctSites /\\ WriterObject /\\ WriteOnce /\\ WakeReady /\\ CloseMicrostep',
  ].join('\n'),
  mutants: [
    { name: 'proof-advance-after-latch', file,
      find: "/\\ cr' = cr \\* fast path: no cursor advance", replace: "/\\ cr' = cr + 1", theorem: 'CallJ' },
    { name: 'proof-append-after-latch', file,
      find: 'IF closed \\* latched', replace: 'IF FALSE', theorem: 'CallJ' },
    { name: 'proof-terminal-past-reservations', file,
      find: 'Fill(wi, Term, "close")', replace: 'Fill(Len(buf), Term, "close")', theorem: 'CloseJ' },
    { name: 'proof-overwrite-terminal', file,
      find: 'Fill(wi, Undef, "loop")', replace: 'Fill(wi - 1, Undef, "loop")', theorem: 'LoopJ' },
    { name: 'proof-payload-in-extra', file,
      find: 'Fill(wi, Undef, "loop")', replace: 'Fill(wi, Term, "loop")', theorem: 'LoopJ' },
    { name: 'proof-fast-path-reuses-object', file,
      find: "/\\ objs' = objs + 1 \\* fast path object", replace: "/\\ objs' = objs", theorem: 'CallJ' },
    { name: 'proof-record-writer-makes-no-object', file,
      find: 'MakesObj == Ret = "ref"', replace: 'MakesObj == FALSE', theorem: 'CloseJ' },
    { name: 'proof-loop-rewrites', file,
      find: "  /\\ wi' = wi + 1\n  /\\ Fill(wi, Undef", replace: "  /\\ wi' = wi\n  /\\ Fill(wi, Undef",
      theorem: 'LoopJ' },
    { name: 'proof-wake-unready', file,
      find: 'eager == old.lis \\/ IsText(p)', replace: 'eager == IsText(p)', theorem: 'RowJ' },
    { name: 'proof-call-between-close-steps', file,
      find: '/\\ Len(sites) < K /\\ ProgramRuns', replace: '/\\ Len(sites) < K', theorem: 'CallJ' },
  ],
};
