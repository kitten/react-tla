export default [
  {
    name: 'cap deferred requests in Next at the primary class count',
    file: 'LaneSelection.tla',
    config: 'LaneSelection.alt.cfg',
    find: ' : Request(class)',
    replace: " : Request(class) /\\ Cardinality(pending' \\cap Deferred) <= 2",
    property: 'ConfiguredClassesCanBeRequested',
  },
  {
    name: 'hard-code two pending deferred classes in the alternate',
    file: 'LaneSelection.tla',
    config: 'LaneSelection.alt.cfg',
    find: '  /\\ class \\in Classes',
    replace: '  /\\ class \\in Classes /\\ Cardinality((pending \\cup {class}) \\cap Deferred) <= 2',
    property: 'ConfiguredClassesCanBeRequested',
  },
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
