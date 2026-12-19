const file = 'DOMEventPriority.tla';
const contract = 'DOMEventPriorityContract.tla';
export default [
  {name: 'priority-library-assume-ambient', file: 'DOMEventPriorityLibrary.tla', property: 'IsolatedRequest',
    find: 'UpdateClass(kind,"none")', replace: 'UpdateClass(kind,"sync")'},
  {name: 'dom-event-downgrade-discrete', file: contract, module: file, property: 'PriorityAdmission',
    find: '-> "sync"', replace: '-> "default"'},
  {name: 'dom-event-downgrade-discrete-alt', file: contract, config: 'DOMEventPriority.alt.cfg',
    property: 'PriorityAdmission', find: '-> "sync"', replace: '-> "default"'},
  {name: 'dom-event-checkpoint-flushes-deferred', file, property: 'FlushBoundary',
    find: 'Checkpoint == Flush("checkpoint", Sync)',
    replace: 'Checkpoint == \\E class \\in Deferred : Flush("checkpoint", class)'},
  {name: 'dom-event-caller-requires-budget', file: 'DOMEventPriorityCaller.tla', property: 'CallerCanAdvance',
    find: '/\\ position < 4', replace: '/\\ position < 4 /\\ remaining > 0'},
];
