export default [
  {
    name: 'start a scheduler task while sync work is pending',
    file: 'ScheduleBoundary.tla',
    find: '  /\\ ~syncPending\n',
    replace: '',
    property: 'SyncBlocksStart',
  },
  {
    name: 'yield an expired task to the host',
    file: 'ScheduleBoundary.tla',
    find: '  /\\ now < Expiration(running)\n',
    replace: '',
    property: 'ExpiredDoesNotYield',
  },
  {
    name: 'run the latest expiration instead of the earliest',
    file: 'ScheduleBoundary.tla',
    find: 'task.expiration <= other.expiration',
    replace: 'task.expiration >= other.expiration',
    property: 'EarliestRuns',
  },
  {
    name: 'change expiration when a task continues',
    file: 'ScheduleBoundary.tla',
    find: 'expiration |-> task.expiration]}',
    replace: 'expiration |-> task.expiration + 1]}',
    property: 'ContinuationKeepsExpiration',
  },
];
