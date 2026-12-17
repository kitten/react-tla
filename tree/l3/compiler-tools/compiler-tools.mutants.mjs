const file = 'CompilerTools.tla';
export default [
  {file, name: 'keep-stale-compiler-lens', property: 'EditorLens',
    find: 'cleared |-> TRUE', replace: 'cleared |-> FALSE'},
  {file, name: 'report-bailout-as-success', property: 'CompileTransport',
    find: 'bailout |-> TRUE', replace: 'bailout |-> FALSE'},
];
