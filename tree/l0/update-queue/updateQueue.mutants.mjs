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
    name: 'compute eager state from the published value',
    find: 'eager ? apply(lastRenderedState, nextId, kind) : []',
    replace: 'eager ? apply(screen, nextId, kind) : []',
    property: 'screenMatchesReference',
  },
  {
    name: 'forget an adjustment carried by an earlier eager result',
    find: 'preparedAdjustments = pass.state.filter((id) => !history.some((request) => request.id === id));',
    replace: 'preparedAdjustments = [];',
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
    name: 'include deferred requests in a sync-only publication',
    module: 'UpdateQueueRefinement.tla',
    find: '!included(queue[index].lane, lanes)',
    replace: '!included(queue[index].lane, lanes) && queue[index].lane !== "deferred-1"',
    property: 'RefinesPublicContract',
  },
  {
    name: 'duplicate an update in the visible result',
    module: 'UpdateQueueRefinement.tla',
    find: '  screen = wipState;',
    replace: '  screen = wipState.concat(wipState);',
    property: 'RefinesPublicContract',
  },
];
