const file = 'CompilerLint.tla';
export default [
  {file, name: 'downgrade-compiler-purity', property: 'CompilerDiagnostic',
    find: 'clock |-> << <<"react-compiler/purity", 2,', replace: 'clock |-> << <<"react-compiler/purity", 1,'},
  {file, name: 'drop-deps-warning', property: 'HookDiagnostics',
    find: 'deps |-> << <<"react-hooks/exhaustive-deps", 1, 74>> >>', replace: 'deps |-> <<>>'},
];
