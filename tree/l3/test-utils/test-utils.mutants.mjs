const file = 'TestUtils.tla';
export default [
  {file, name: 'omit-TestUtils-pointer', property: 'EventSequence',
    find: 'Step("pointer",', replace: 'FALSE /\\ Step("pointer",'},
  {file, name: 'omit-TestUtils-fallback', property: 'EventSequence',
    find: 'Step("fallback",', replace: 'FALSE /\\ Step("fallback",'},
  {file, name: 'omit-TestUtils-tasks', property: 'TaskAssertions',
    find: 'Step("tasks",', replace: 'FALSE /\\ Step("tasks",'},
  {file, name: 'omit-TestUtils-resolve', property: 'SuspenseRetry',
    find: 'Step("resolve",', replace: 'FALSE /\\ Step("resolve",'},
  {file, name: 'omit-TestUtils-reject', property: 'SuspenseRetry',
    find: 'Step("reject",', replace: 'FALSE /\\ Step("reject",'},
  {file, name: 'omit-pointer-release', property: 'EventSequence',
    find: 'IF enabled THEN <<"pointerup">>', replace: 'IF enabled THEN <<>>'},
  {file, name: 'task-before-promise', property: 'TaskAssertions',
    find: 'order |-> <<"microtask", "task">>', replace: 'order |-> <<"task", "microtask">>'},
  {file, name: 'retry-new-cache', property: 'SuspenseRetry',
    find: 'ids |-> <<id, id>>', replace: 'ids |-> <<id, id + 1>>'},
];
