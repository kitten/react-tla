const file = 'CompilerTools.tla';
export default [
  {file, name: 'rerun-CompilerTools-after-result', property: 'EditorLens',
    find: 'Step(kind, value) == phase = "start"', replace: 'Step(kind, value) == TRUE'},
  {file, name: 'omit-CompilerTools-lenses', property: 'EditorLens',
    find: 'Step("lenses",', replace: 'FALSE /\\ Step("lenses",'},
  {file, name: 'omit-CompilerTools-locked', property: 'CompileTransport',
    find: 'Step("locked",', replace: 'FALSE /\\ Step("locked",'},
  {file, name: 'omit-CompilerTools-aligned', property: 'CompileTransport',
    find: 'Step("aligned",', replace: 'FALSE /\\ Step("aligned",'},
  {file, name: 'keep-stale-compiler-lens', property: 'EditorLens',
    find: 'cleared |-> TRUE', replace: 'cleared |-> FALSE'},
  {file, name: 'report-bailout-as-success', property: 'CompileTransport',
    find: 'bailout |-> TRUE', replace: 'bailout |-> FALSE'},
];
