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
    find: 'Flag(id, n1, n2, n3) == kind[id] = "consumer" /\\ Moved(id, n1, n2, n3)',
    replace: 'Flag(id, n1, n2, n3) == kind[id] = "consumer"',
    property: 'UnchangedKeepsReading',
  },
  {
    name: 'leave revised false when the provider value changes',
    file: 'ContextContract.tla',
    find: 'Flag(id, n1, n2, n3) == kind[id] = "consumer" /\\ Moved(id, n1, n2, n3)',
    replace: 'Flag(id, n1, n2, n3) == kind[id] = "consumer" /\\ FALSE',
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
    find: 'ELSE IF found = 0 THEN 0 ELSE ValueOf(found, n1, n2, n3)',
    replace: 'ELSE IF found = 0 THEN 0 ELSE IF id = 3 /\\ kind[2] = "consumer" /\\ ImplementedNearest(2) = found /\\ found # 0 THEN IF ValueOf(found, n1, n2, n3) = 1 THEN 2 ELSE 1 ELSE ValueOf(found, n1, n2, n3)',
    property: 'OneCommitOneValue',
  },
];
