const file = 'TestOutput.tla';
export default [
  {file, name: 'omit-TestOutput-mutation', property: 'NoopFlush',
    find: 'Step("mutation",', replace: 'FALSE /\\ Step("mutation",'},
  {file, name: 'omit-TestOutput-persistent', property: 'NoopFlush',
    find: 'Step("persistent",', replace: 'FALSE /\\ Step("persistent",'},
  {file, name: 'omit-TestOutput-query', property: 'InstanceQueries',
    find: 'Step("query",', replace: 'FALSE /\\ Step("query",'},
  {file, name: 'omit-TestOutput-compare', property: 'OutputMatcher',
    find: 'Step("compare",', replace: 'FALSE /\\ Step("compare",'},
  {file, name: 'noop-reuse-clone', property: 'NoopFlush',
    find: 'same |-> mutable', replace: 'same |-> TRUE'},
  {file, name: 'query-old-name', property: 'InstanceQueries',
    find: '<<"box", "new", "a", "b">>,', replace: '<<"box", "old", "a", "b">>,'},
  {file, name: 'accept-wrong-jsx', property: 'OutputMatcher',
    find: 'mismatch |-> FALSE', replace: 'mismatch |-> TRUE'},
];
