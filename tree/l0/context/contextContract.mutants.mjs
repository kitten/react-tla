export default [
  {
    name: 'read the outer provider instead of the nearest',
    file: 'ContextContract.tla',
    find: 'above[q] \\subseteq above[p] \\* nearest',
    replace: 'above[p] \\subseteq above[q] \\* nearest',
    property: 'ReadsNearest',
  },
  {
    name: 'revise a consumer whose provider value did not change',
    file: 'ContextContract.tla',
    find: 'Flag(id, values) == kind[id] = "consumer" /\\ Moved(id, values)',
    replace: 'Flag(id, values) == kind[id] = "consumer"',
    property: 'UnchangedKeepsReading',
  },
  {
    name: 'leave revised false when the provider value changes',
    file: 'ContextContract.tla',
    find: 'Flag(id, values) == kind[id] = "consumer" /\\ Moved(id, values)',
    replace: 'Flag(id, values) == kind[id] = "consumer" /\\ FALSE',
    property: 'ChangedValueReachesConsumers',
  },
  {
    name: 'match a provider without checking its context',
    file: 'ContextContract.tla',
    find: 'ctx[p] = wanted',
    replace: 'TRUE',
    property: 'ContextsDoNotInterfere',
  },
  {
    name: 'split two consumers of one provider',
    file: 'ContextContract.tla',
    find: 'ELSE IF found = NoParent THEN DefaultValue ELSE values[found]',
    replace: 'ELSE IF found = NoParent THEN DefaultValue ELSE IF (\\E peer \\in Ids : peer < id /\\ kind[peer] = "consumer" /\\ ImplementedNearest(peer) = found) THEN CHOOSE other \\in Values : other # values[found] ELSE values[found]',
    property: 'OneCommitOneValue',
  },
];
