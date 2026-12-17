const file = 'TestOutput.tla';
export default [
  {file, name: 'noop-reuse-clone', property: 'NoopFlush',
    find: 'same |-> mutable', replace: 'same |-> TRUE'},
  {file, name: 'query-old-name', property: 'InstanceQueries',
    find: '<<"box", "new", "a", "b">>,', replace: '<<"box", "old", "a", "b">>,'},
  {file, name: 'accept-wrong-jsx', property: 'OutputMatcher',
    find: 'mismatch |-> FALSE', replace: 'mismatch |-> TRUE'},
];
