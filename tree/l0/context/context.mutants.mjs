export default [
  {
    name: 'skip the nearest provider',
    file: 'context.ts',
    find: 'const found1 = publishedNearest(parentOf(1), wanted(1), false);',
    replace: 'const found1 = publishedNearest(parentOf(1), wanted(1), true);',
    property: 'readsNearest',
  },
  {
    name: 'mark an unchanged consumer revised',
    file: 'context.ts',
    find: 'revised1 = role1 === "consumer" && moved(found1);',
    replace: 'revised1 = role1 === "consumer";',
    property: 'unchangedKeepsReading',
  },
  {
    name: 'forget to revise a consumer whose provider changed',
    file: 'context.ts',
    find: 'revised2 = role2 === "consumer" && moved(found2);',
    replace: 'revised2 = role2 === "consumer" && false;',
    property: 'changedValueReachesConsumers',
  },
  {
    name: 'let a provider of another context satisfy the read',
    file: 'context.ts',
    find: 'return provider && same;',
    replace: 'return provider;',
    property: 'contextsDoNotInterfere',
  },
  {
    name: 'give one of two consumers the other value',
    file: 'context.ts',
    find: 'reading2 = role2 === "consumer" ? readPublished(found2) : 0;',
    replace: 'reading2 = role2 === "consumer" && role1 === "consumer" && found1 === found2 && found2 >= 0 ? (readPublished(found2) === 1 ? 2 : 1) : role2 === "consumer" ? readPublished(found2) : 0;',
    property: 'oneCommitOneValue',
  },
];
