const file = 'TestUtils.tla';
export default [
  {file, name: 'omit-pointer-release', property: 'EventSequence',
    find: 'IF enabled THEN <<"pointerup">>', replace: 'IF enabled THEN <<>>'},
  {file, name: 'task-before-promise', property: 'TaskAssertions',
    find: 'order |-> <<"microtask", "task">>', replace: 'order |-> <<"task", "microtask">>'},
  {file, name: 'retry-new-cache', property: 'SuspenseRetry',
    find: 'ids |-> <<id, id>>', replace: 'ids |-> <<id, id + 1>>'},
];
