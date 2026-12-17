const file = 'CompilerSnap.tla';
export default [
  {file, name: 'accept-edited-compiler-snapshot', property: 'SnapshotMatch',
    find: 'changed |-> FALSE', replace: 'changed |-> TRUE'},
  {file, name: 'allow-error-fixture-success', property: 'FixtureStatus',
    find: 'wrong |-> FALSE', replace: 'wrong |-> TRUE'},
];
