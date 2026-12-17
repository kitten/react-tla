const file = 'ActContinuations.tla';
export default [
  {file, name: 'warn-only-first-overlap', property: 'ScopeOrder',
    find: 'IF depth = saved + 1', replace: 'IF depth = saved + 1 \\/ step = 1'},
  {file, name: 'replace-rejection', property: 'RejectionDrain',
    find: '1 -> <<"reject",TRUE', replace: '1 -> <<"reject",FALSE'},
  {file, name: 'drop-queued-render', property: 'RejectionDrain',
    find: 'OTHER -> <<"recovered",<<>>,<<"render","effect">>>>',
    replace: 'OTHER -> <<"recovered",<<>>,<<>>>>'},
  {file, name: 'repeat-missing-await', property: 'AwaitDiagnostic',
    find: 'step = 0 THEN <<"async">>', replace: 'step < 2 THEN <<"async">>'},
  {file, name: 'production-act', config: 'ActContinuations.alt.cfg', property: 'AwaitDiagnostic',
    find: "output' = <<Development>>", replace: "output' = <<TRUE>>"},
  {file, name: 'skip-passive-continuation', property: 'SuspendedQueue',
    find: 'THEN <<<<"read","read","ready","effect">>', replace: 'THEN <<<<"read","read","ready">>'},
  {file, name: 'warn-before-suspension-turn', property: 'SuspendedQueue',
    find: 'step = 1 /\\ scenario = "late"', replace: 'step = 0 /\\ scenario = "late"'},
];
