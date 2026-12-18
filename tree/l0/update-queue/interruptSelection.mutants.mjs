const file = '../../../public/environments/UpdateQueueClassSelection.tla';
export default [
  {file, config: 'InterruptSelection.cfg', name: 'publish the interrupted deferred attempt before sync',
    find: '(Sync \\in OutstandingClasses => reserved = {Sync})', replace: 'TRUE', property: 'SyncFirst'},
  {file, config: 'InterruptSelection.cfg', name: 'leave an interrupted reservation unabortable',
    find: 'Abort ==', replace: 'Abort ==\n  /\\ Sync \\notin OutstandingClasses', property: 'Resumable'},
];
