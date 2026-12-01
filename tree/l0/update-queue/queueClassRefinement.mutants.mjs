export default [
  {
    name: 'skip a class that the render included',
    file: 'UpdateQueueContract.tla',
    module: 'QueueClassRefinement.tla',
    find: 'item.id \\in acknowledged \\/ item.classes \\cap includedClasses # {}',
    replace: 'item.id \\in acknowledged',
    property: 'ClassInclusionMatches',
  },
];
