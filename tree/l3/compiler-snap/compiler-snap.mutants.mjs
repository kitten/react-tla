const file = 'CompilerSnap.tla';
export default [
  {file, name: 'rerun-CompilerSnap-after-result', property: 'SnapshotMatch',
    find: 'Step(kind, value) == phase = "start"', replace: 'Step(kind, value) == TRUE'},
  {file, name: 'omit-CompilerSnap-snapshot', property: 'SnapshotMatch',
    find: 'Step("snapshot",', replace: 'FALSE /\\ Step("snapshot",'},
  {file, name: 'omit-CompilerSnap-controls', property: 'FixtureStatus',
    find: 'Step("controls",', replace: 'FALSE /\\ Step("controls",'},
  {file, name: 'accept-edited-compiler-snapshot', property: 'SnapshotMatch',
    find: 'changed |-> FALSE', replace: 'changed |-> TRUE'},
  {file, name: 'allow-error-fixture-success', property: 'FixtureStatus',
    find: 'wrong |-> FALSE', replace: 'wrong |-> TRUE'},
];
