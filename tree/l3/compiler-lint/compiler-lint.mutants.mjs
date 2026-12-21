const file = 'CompilerLint.tla';
export default [
  {file, name: 'rerun-CompilerLint-after-result', property: 'CompilerDiagnostic',
    find: 'Step(kind, value) == phase = "start"', replace: 'Step(kind, value) == TRUE'},
  {file, name: 'omit-CompilerLint-react-compiler', property: 'CompilerDiagnostic',
    find: 'Step("react-compiler",', replace: 'FALSE /\\ Step("react-compiler",'},
  {file, name: 'omit-CompilerLint-react-hooks', property: 'HookDiagnostics',
    find: 'Step("react-hooks",', replace: 'FALSE /\\ Step("react-hooks",'},
  {file, name: 'downgrade-compiler-purity', property: 'CompilerDiagnostic',
    find: 'clock |-> << <<"react-compiler/purity", 2,', replace: 'clock |-> << <<"react-compiler/purity", 1,'},
  {file, name: 'drop-deps-warning', property: 'HookDiagnostics',
    find: 'deps |-> << <<"react-hooks/exhaustive-deps", 1, 74>> >>', replace: 'deps |-> <<>>'},
];
