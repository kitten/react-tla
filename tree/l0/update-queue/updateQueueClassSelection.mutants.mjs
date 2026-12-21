export default [
  {
    name: 'exclude entanglement from ReserveAny',
    file: '../../../public/environments/UpdateQueueClassSelection.tla',
    config: 'UpdateQueueReserveAnyCheck.alt.cfg',
    find: 'entangled \\in SUBSET Classes',
    replace: 'entangled \\in {{}}',
    property: 'CoversEveryReservation',
  },
  {
    name: 'allow Sync reservation to entangle a pending deferred class',
    file: '../../../public/environments/UpdateQueueClassSelection.tla',
    module: 'UpdateQueueClassSelectionCheck.tla',
    find: '  /\\ (rootChoice = {Sync} => entangled = {})',
    replace: '  /\\ TRUE',
    property: 'ReservedRespectsEntanglementPremise',
  },
  {
    name: 'allow entangling a non-pending deferred class across two deferred classes',
    file: '../../../public/environments/UpdateQueueClassSelection.tla',
    config: 'UpdateQueueClassSelectionCheck.alt.cfg',
    find: '  /\\ entangled \\subseteq (pending \\cap DeferredClasses) \\ rootChoice',
    replace: '  /\\ entangled \\subseteq DeferredClasses \\ rootChoice',
    property: 'ReservationMatchesPending',
  },
  {
    name: 'allow deferred root choice while Sync is pending',
    file: '../../../public/environments/UpdateQueueClassSelection.tla',
    module: 'UpdateQueueClassSelectionCheck.tla',
    find: '     \\/ /\\ Sync \\notin pending /\\ Cardinality(rootChoice) = 1 /\\ rootChoice \\subseteq pending',
    replace: '     \\/ /\\ Cardinality(rootChoice) = 1 /\\ rootChoice \\subseteq pending',
    property: 'ReservationMatchesPending',
  },
  ...['SubmitUrgent', 'SubmitDeferred', 'ReserveStep', 'AbortStep', 'PublishStep'].map(action => {
    const find = 'Next == SubmitUrgent \\/ SubmitDeferred \\/ ReserveStep \\/ AbortStep \\/ PublishStep';
    return {
      name: 'omit ' + action + ' in the class-selection driver',
      file: 'UpdateQueueClassSelectionCheck.tla',
      property: 'ReservedRespectsEntanglementPremise',
      find, replace: find.replace(action, 'FALSE'),
    };
  }),
  {
    name: 'hide entanglement from the ReserveAny reference choices',
    file: 'UpdateQueueClassSelectionCheck.tla',
    config: 'UpdateQueueClassSelectionCheck.alt.cfg',
    find: 'extra \\in SUBSET DeferredClasses',
    replace: 'extra \\in {{}}',
    property: 'ReservedRespectsEntanglementPremise',
  },
];
