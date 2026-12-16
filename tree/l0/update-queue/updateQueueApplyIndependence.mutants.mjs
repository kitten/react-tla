export default [
  {
    name: 'keep original lane on cloned update during skip-rebase',
    file: 'UpdateQueueApplyIndependence.tla',
    find: 'ELSE Append(pass.baseQueue, [u EXCEPT !.lane = "none"]),',
    replace: 'ELSE Append(pass.baseQueue, u),',
    property: 'ScreenMatchesApplyFold',
  },
  {
    name: 'overwrite baseState after first skipped update',
    file: 'UpdateQueueApplyIndependence.tla',
    find: 'baseState |-> IF Len(pass.baseQueue) = 0 THEN pass.state ELSE pass.baseState,',
    replace: 'baseState |-> pass.state,',
    property: 'ScreenMatchesApplyFold',
  },
  {
    name: 'publish baseState instead of wipState on commit',
    file: 'UpdateQueueApplyIndependence.tla',
    find: '/\\ screen\' = wipState',
    replace: '/\\ screen\' = wipBaseState',
    property: 'RefinesContractWithApply',
  },
  {
    name: 'allow eager evaluation while non-identity updates are queued on pair reducer',
    file: 'UpdateQueueApplyIndependence.tla',
    config: 'UpdateQueueApplyIndependence.alt.cfg',
    find: '  /\\ LET queued == curBaseQueue \\o pending\n     IN ~(eager /\\ (markedSkipped # {} \\/\n           \\E i \\in DOMAIN queued : ~queued[i].eager \\/ queued[i].kind # "identity"))',
    replace: '  /\\ TRUE',
    property: 'ScreenMatchesApplyFold',
  },
];
