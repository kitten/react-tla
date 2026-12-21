const file = '../../../public/environments/UpdateQueueClassSelection.tla';
const omission = (step, find, replace) => ({
  file: 'InterruptSelection.tla', name: 'omit ' + step + ' from the interrupt driver',
  find, replace, property: 'Resumable',
});
export default [
  omission('sync arrival', 'Yield \\/ Interrupt \\/ Service', 'Yield \\/ Service'),
  omission('service', 'Interrupt \\/ Service', 'Interrupt'),
  omission('publication', '/\\ S!Publish(3, <<>>) /\\ frames', '/\\ FALSE /\\ S!Publish(3, <<>>) /\\ frames'),
  omission('abort', '/\\ S!Abort /\\ UNCHANGED frames', '/\\ FALSE /\\ S!Abort /\\ UNCHANGED frames'),
  {file, config: 'InterruptSelection.cfg', name: 'publish the interrupted deferred attempt before sync',
    find: '(Sync \\in OutstandingClasses => reserved = {Sync})', replace: 'TRUE', property: 'SyncFirst'},
  {file, config: 'InterruptSelection.cfg', name: 'leave an interrupted reservation unabortable',
    find: 'Abort ==', replace: 'Abort ==\n  /\\ Sync \\notin OutstandingClasses', property: 'Resumable'},
];
