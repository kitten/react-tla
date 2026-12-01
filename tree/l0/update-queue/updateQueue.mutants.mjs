export default [
  {
    name: 'drop the replay copy after a skipped request',
    find: 'pass.baseQueue.concat([{ ...queue[index], lane: "none" }])',
    replace: 'pass.baseQueue',
    property: 'screenMatchesReference',
  },
  {
    name: 'lose pending requests when the attempt is discarded',
    find: '  curBaseQueue = queue;\n',
    replace: '',
    property: 'requestsRemainAvailable',
  },
  {
    name: 'save state before the last skip instead of the first',
    find: 'baseState: pass.baseQueue.length === 0 ? pass.state : pass.baseState,',
    replace: 'baseState: pass.state,',
    property: 'screenMatchesReference',
  },
  {
    name: 'use the pre-request state as the eager result',
    find: 'eager ? apply(screen, nextId, kind) : []',
    replace: 'eager ? screen : []',
    property: 'screenMatchesReference',
  },
  {
    name: 'persist a render adjustment over deferred work',
    find: 'if (wipBaseQueue.length === 0) wipBaseState = wipState;',
    replace: 'wipBaseState = wipState;',
    property: 'screenMatchesReference',
  },
  {
    name: 'reset the committed base state after every publication',
    find: '  curBaseState = wipBaseState;',
    replace: '  curBaseState = [];',
    property: 'convergesToInsertionOrder',
  },
  {
    name: 'duplicate an update in the visible result',
    module: 'UpdateQueueRefinement.tla',
    find: '  screen = wipState;',
    replace: '  screen = wipState.concat(wipState);',
    property: 'RefinesPublicContract',
  },
];
