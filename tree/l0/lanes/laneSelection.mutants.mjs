export default [
  {
    name: 'render only one fixed deferred class',
    file: 'LaneSelection.tla',
    find: 'Cardinality(rootChoice) = 1',
    replace: 'rootChoice = {CHOOSE class \\in Deferred : TRUE}',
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
