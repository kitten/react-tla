export default [
  {
    name: 'allow Sync reservation to entangle a pending deferred class',
    file: 'UpdateQueueClassSelection.tla',
    module: 'UpdateQueueClassSelectionCheck.tla',
    find: '  /\\ (rootChoice = {Sync} => entangled = {})',
    replace: '  /\\ TRUE',
    property: 'ReservedRespectsEntanglementPremise',
  },
  {
    name: 'allow entangling a non-pending deferred class across two deferred classes',
    file: 'UpdateQueueClassSelection.tla',
    config: 'UpdateQueueClassSelectionCheck.alt.cfg',
    find: '  /\\ entangled \\subseteq (pending \\cap DeferredClasses) \\ rootChoice',
    replace: '  /\\ entangled \\subseteq DeferredClasses \\ rootChoice',
    property: 'ReservationMatchesPending',
  },
  {
    name: 'allow deferred root choice while Sync is pending',
    file: 'UpdateQueueClassSelection.tla',
    module: 'UpdateQueueClassSelectionCheck.tla',
    find: '     \\/ /\\ Sync \\notin pending /\\ Cardinality(rootChoice) = 1 /\\ rootChoice \\subseteq pending',
    replace: '     \\/ /\\ Cardinality(rootChoice) = 1 /\\ rootChoice \\subseteq pending',
    property: 'ReservationMatchesPending',
  },
];
