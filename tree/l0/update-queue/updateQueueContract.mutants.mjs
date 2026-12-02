export default [
  {
    name: 'forget an unpublished calculation',
    file: 'UpdateQueueContract.tla',
    module: 'UpdateQueueLibrary.tla',
    find: "calculations' = calculations \\cup ({Without(adjustments, acknowledged)} \\ {<<>>})",
    replace: 'UNCHANGED calculations',
    property: 'CompleteCalculationsRequired',
  },
  {
    name: 'accept an incomplete calculation inventory',
    file: 'UpdateQueueContract.tla',
    module: 'UpdateQueueLibrary.tla',
    find: '  /\\ prepared = calculations\n',
    replace: '',
    property: 'CompleteCalculationsRequired',
  },
  {
    name: 'omit the library submission bound',
    file: 'UpdateQueueLibrary.tla',
    module: 'UpdateQueueLibrary.tla',
    find: '  /\\ request.id \\in 1..MaxCalls\n',
    replace: '',
    property: 'CompleteCalculationsRequired',
  },
];
