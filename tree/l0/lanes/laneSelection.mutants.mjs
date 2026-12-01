export default [
  {
    name: 'render only the earliest deferred class',
    file: 'LaneSelection.tla',
    find: 'Cardinality(rootChoice) = 1',
    replace: 'rootChoice = {"d1"}',
    property: 'LaterDeferredRemainsEligible',
  },
  {
    name: 'let a deferred class preempt sync',
    file: 'LaneSelection.tla',
    find: 'Sync \\notin pending /\\ ',
    replace: '',
    property: 'SyncRendersBeforeDeferred',
  },
];
