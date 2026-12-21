export default [
  {
    name: 'omit a configured submission class from the driver',
    file: 'QueueClassRefinement.tla',
    find: 'class \\in Classes : Submit(class)',
    replace: 'class \\in Classes \\ {"d1"} : Submit(class)',
    property: 'ClassInclusionMatches',
  },
  {
    name: 'restrict the driver to publishing every class at once',
    file: 'QueueClassRefinement.tla',
    find: '\\E included \\in SUBSET Classes : Publish(included)',
    replace: 'Publish(Classes)',
    property: 'ClassInclusionMatches',
  },
  {
    name: 'disable publication when an earlier acknowledgement is outside the selection',
    file: '../../../public/contracts/UpdateQueueContract.tla',
    module: 'QueueClassRefinement.tla',
    find: 'item.id \\in acknowledged \\/ item.classes \\cap includedClasses # {}',
    replace: 'item.classes \\cap includedClasses # {}',
    property: 'ClassInclusionMatches',
  },
  {
    name: 'skip a class that the render included',
    file: '../../../public/contracts/UpdateQueueContract.tla',
    module: 'QueueClassRefinement.tla',
    find: 'item.id \\in acknowledged \\/ item.classes \\cap includedClasses # {}',
    replace: 'item.id \\in acknowledged',
    property: 'ClassInclusionMatches',
  },
];
